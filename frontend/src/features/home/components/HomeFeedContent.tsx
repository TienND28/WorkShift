import { useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  HomeFilters,
  type JobFilters,
} from "@/features/home/components/HomeFilters";
import {
  HomeJobCard,
  type HomeJob,
} from "@/features/home/components/HomeJobCard";
import { jobPostingApi } from "@/lib/api/job-posting.api";

export function HomeFeedContent() {
  const [jobs, setJobs] = useState<HomeJob[]>([]);
  const [params, setParams] = useSearchParams();
  const filters = useMemo<JobFilters>(
    () => ({
      search: params.get("search") ?? "",
      position: params.get("position") ?? "",
      province: params.get("province") ?? "",
      urgent: params.get("urgent") === "true",
    }),
    [params],
  );
  const page = Math.max(1, Number(params.get("page")) || 1);
  const setPage = (next: number) => {
    const query = new URLSearchParams(params);
    query.set("page", String(next));
    setParams(query);
  };
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setIsLoading(true);
      setError(null);
      jobPostingApi
        .searchPublic({ ...filters, page, limit: 10 }, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) {
            setJobs(result.items);
            setTotalPages(Math.max(1, result.pagination.totalPages));
          }
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setError("Không thể tải danh sách việc làm. Vui lòng thử lại.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsLoading(false);
        });
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [filters, page]);

  const updateFilters = (next: JobFilters) => {
    const query = new URLSearchParams();
    if (next.search) query.set("search", next.search);
    if (next.position) query.set("position", next.position);
    if (next.province) query.set("province", next.province);
    if (next.urgent) query.set("urgent", "true");
    setParams(query, { replace: true });
  };

  return (
    <div id="home-feed" className="scroll-mt-24 space-y-5">
      <HomeFilters value={filters} onChange={updateFilters} />
      {isLoading ? (
        <div className="flex h-40 items-center justify-center rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-col items-center gap-2">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-200 border-t-[#00B14F]" />
            <p className="text-sm font-semibold text-slate-500">
              Đang tìm ca phù hợp...
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-center text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white py-12 text-center">
          <p className="font-semibold text-slate-700">
            Chưa tìm thấy ca phù hợp
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Thử bỏ bớt bộ lọc hoặc tìm bằng tên vị trí khác.
          </p>
        </div>
      ) : (
        <>
          <section className="space-y-4" aria-label="Danh sách công việc">
            {jobs.map((job) => (
              <HomeJobCard key={job.id} job={job} />
            ))}
          </section>
          {totalPages > 1 && (
            <nav
              className="flex items-center justify-center gap-3"
              aria-label="Phân trang việc làm"
            >
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                Trang trước
              </button>
              <span className="text-sm text-slate-600">
                Trang {page}/{totalPages}
              </span>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                Trang sau
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
