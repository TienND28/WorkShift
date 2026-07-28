import { useEffect, useState } from "react";
import { HomeFilters } from "@/features/home/components/HomeFilters";
import {
  HomeJobCard,
  type HomeJob,
} from "@/features/home/components/HomeJobCard";
import { jobPostingApi } from "@/lib/api/job-posting.api";

export function HomeFeedContent() {
  const [jobs, setJobs] = useState<HomeJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    jobPostingApi
      .getFeed()
      .then((data) => {
        if (active) {
          setJobs(data);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          console.error(err);
          setError("Không thể kết nối máy chủ. Vui lòng tải lại trang.");
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div id="home-feed" className="scroll-mt-24 space-y-5">
      <HomeFilters />

      {isLoading ? (
        <div className="flex h-40 items-center justify-center rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-col items-center gap-2">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-200 border-t-[#00B14F]" />
            <p className="text-sm font-semibold text-slate-500">
              Đang tải tin tuyển dụng...
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-center text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white py-12 text-center text-sm font-semibold text-slate-500">
          Hiện tại chưa có tin tuyển dụng nào hoạt động.
        </div>
      ) : (
        <section className="space-y-4" aria-label="Danh sách công việc">
          {jobs.map((job) => (
            <HomeJobCard key={job.id} job={job} />
          ))}
        </section>
      )}
    </div>
  );
}
