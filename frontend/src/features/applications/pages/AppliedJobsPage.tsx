import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApplicationCard } from "@/features/applications/components/ApplicationCard";
import { applicationApi } from "@/features/applications/api/application.api";
import type { WorkerApplication } from "@/features/applications/types/application.types";

export function AppliedJobsPage() {
  const [items, setItems] = useState<WorkerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { applicationApi.listMine({ limit: 50 }).then((data) => setItems(data.items)).catch(() => setError("Không thể tải danh sách ứng tuyển.")) .finally(() => setLoading(false)); }, []);
  return (
    <main className="min-h-dvh ws-workspace px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-end justify-between gap-4"><div><p className="text-sm font-semibold text-[#009643]">Hồ sơ ứng tuyển</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Việc đã ứng tuyển</h1><p className="mt-1 text-sm text-slate-500">Theo dõi phản hồi và các ca bạn đã chọn.</p></div><Link to="/jobs/casual" className="text-sm font-semibold text-[#009643] hover:underline">Tìm thêm việc</Link></div>
        {loading ? <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Đang tải hồ sơ...</div> : error ? <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div> : items.length === 0 ? <div className="rounded-lg border border-slate-200 bg-white p-10 text-center"><p className="font-semibold text-slate-700">Bạn chưa ứng tuyển ca nào</p><Link to="/jobs/casual" className="mt-3 inline-flex rounded-md bg-action px-4 py-2 text-sm font-bold text-white">Khám phá việc casual</Link></div> : <div className="space-y-4">{items.map((item) => <ApplicationCard key={item.id} application={item} />)}</div>}
      </div>
    </main>
  );
}
