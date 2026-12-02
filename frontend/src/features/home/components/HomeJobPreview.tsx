import { ArrowRight, Building2, MapPin, Search, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { jobPostingApi } from "@/lib/api/job-posting.api";
import type { HomeJob } from "./HomeJobCard";

export function HomeJobPreview() {
  const [jobs, setJobs] = useState<HomeJob[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    jobPostingApi
      .searchPublic({ page: 1, limit: 3 })
      .then((result) => {
        if (current) {
          setJobs(result.items);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (current) setStatus("error");
      });
    return () => {
      current = false;
    };
  }, [retry]);
  return (
    <section className="home-section" aria-labelledby="open-jobs-title">
      <div className="home-section-heading">
        <div>
          <h2 id="open-jobs-title">Ca làm mới. Cơ hội mới.</h2>
          <p>Tìm một công việc phù hợp để bắt đầu ngày của bạn.</p>
        </div>
        <Link className="home-section-link" to="/jobs/casual">
          Xem tất cả
          <ArrowRight size={15} />
        </Link>
      </div>
      {status === "loading" ? (
        <div
          className="job-preview-grid"
          aria-label="Đang tải việc làm"
          aria-busy="true"
        >
          {[1, 2, 3].map((n) => (
            <div key={n} className="job-preview animate-pulse space-y-5">
              <div className="h-9 w-3/5 rounded bg-[#f2f2ec]" />
              <div className="h-4 rounded bg-[#f2f2ec]" />
              <div className="h-4 w-2/3 rounded bg-[#f2f2ec]" />
            </div>
          ))}
        </div>
      ) : status === "error" ? (
        <div className="home-empty">
          <span className="home-empty-icon">
            <RotateCw size={23} />
          </span>
          <div>
            <h3>Chưa thể tải cơ hội việc làm</h3>
            <p>Kết nối đang gián đoạn. Bạn có thể thử tải lại danh sách.</p>
            <button
              className="mt-3 text-xs font-semibold underline underline-offset-4"
              onClick={() => {
                setStatus("loading");
                setRetry((v) => v + 1);
              }}
            >
              Thử lại
            </button>
          </div>
        </div>
      ) : jobs.length === 0 ? (
        <div className="home-empty">
          <span className="home-empty-icon">
            <Search size={25} />
          </span>
          <div>
            <h3>Chờ một ca làm phù hợp với bạn.</h3>
            <p>
              Các cơ hội mới sẽ xuất hiện tại đây khi doanh nghiệp đăng tuyển.
              Trong lúc đó, hãy chuẩn bị hồ sơ để sẵn sàng ứng tuyển.
            </p>
            <Link
              to="/login?next=%2F"
              className="mt-3 inline-flex items-center gap-2 text-xs font-semibold"
            >
              Chuẩn bị hồ sơ
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      ) : (
        <div className="job-preview-grid">
          {jobs.map((job) => {
            const salary = job.shiftDates.length
              ? Math.min(...job.shiftDates.map((s) => s.salary))
              : null;
            return (
              <Link
                to={`/jobs/casual/${job.id}`}
                className="job-preview"
                key={job.id}
              >
                <div className="job-preview-org">
                  <span>
                    <Building2 size={19} />
                  </span>
                  {job.organization.name}
                </div>
                <h3>{job.title}</h3>
                <p className="job-preview-meta">
                  <MapPin size={12} />
                  <span className="truncate">{job.location}</span>
                </p>
                <div className="job-preview-bottom">
                  <span>
                    {salary == null
                      ? "Trao đổi khi ứng tuyển"
                      : `${salary.toLocaleString("vi-VN")} đ / ca`}
                  </span>
                  <ArrowRight size={15} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
