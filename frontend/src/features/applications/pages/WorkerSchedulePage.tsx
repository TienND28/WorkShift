import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { applicationApi } from "@/features/applications/api/application.api";
import type { WorkerApplication } from "@/features/applications/types/application.types";

export function WorkerSchedulePage() {
  const [applications, setApplications] = useState<WorkerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    applicationApi
      .listMine({ status: "ACCEPTED", limit: 50 })
      .then((data) => setApplications(data.items))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);
  const shifts = useMemo(
    () =>
      applications
        .flatMap((application) =>
          application.shiftDateIds.map((shift) => ({ ...shift, application })),
        )
        .sort((a, b) =>
          `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`),
        ),
    [applications],
  );
  return (
    <main className="min-h-dvh ws-workspace px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <p className="text-sm font-semibold text-[#009643]">Lịch cá nhân</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Ca làm sắp tới
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Chỉ hiển thị các ca đã được nhà tuyển dụng chấp nhận.
          </p>
        </div>
        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Đang tải lịch...
          </div>
        ) : error ? (
          <div role="alert" className="ws-panel p-6 text-sm text-red-700">
            Chưa thể tải lịch làm việc. Vui lòng tải lại trang để thử lại.
          </div>
        ) : shifts.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-700">
              Chưa có ca làm đã xác nhận
            </p>
            <Link
              to="/applications"
              className="mt-2 inline-block text-sm font-semibold text-[#009643]"
            >
              Xem hồ sơ ứng tuyển
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {shifts.map((shift) => (
              <article
                key={shift._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {shift.application.jobPostingId.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {shift.application.organizationId.name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-[#0A4B3E]">
                    {new Date(shift.date).toLocaleDateString("vi-VN")}
                  </p>
                  <p className="text-sm text-slate-600">
                    {shift.startTime} – {shift.endTime}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
