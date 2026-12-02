import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HomeJobCard, type HomeJob } from "@/features/home/components/HomeJobCard";
import { jobPostingApi } from "@/lib/api/job-posting.api";

export function JobDetailPage() {
  const { postingId = "" } = useParams();
  const [job, setJob] = useState<(HomeJob & { viewCount: number }) | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { jobPostingApi.getPublicDetail(postingId).then(setJob).catch(() => setError(true)); }, [postingId]);
  return <main className="min-h-dvh ws-workspace px-4 py-8"><div className="mx-auto max-w-5xl"><Link to="/jobs/casual" className="mb-5 inline-flex text-sm font-semibold text-[#009643] hover:underline">← Quay lại danh sách việc</Link>{error ? <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">Tin tuyển dụng không tồn tại hoặc đã đóng.</div> : !job ? <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Đang tải chi tiết...</div> : <><div className="mb-3 text-right text-xs text-slate-400">{job.viewCount} lượt xem</div><HomeJobCard job={job} /></>}</div></main>;
}
