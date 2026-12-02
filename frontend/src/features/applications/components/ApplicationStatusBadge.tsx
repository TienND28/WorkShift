import type { ApplicationStatus } from "@/features/applications/types/application.types";

const statusConfig: Record<ApplicationStatus, { label: string; className: string }> = {
  PENDING: { label: "Chờ duyệt", className: "border-amber-200 bg-amber-50 text-amber-700" },
  SHORTLISTED: { label: "Đang cân nhắc", className: "border-blue-200 bg-blue-50 text-blue-700" },
  ACCEPTED: { label: "Đã nhận", className: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  REJECTED: { label: "Không phù hợp", className: "border-slate-200 bg-slate-100 text-slate-600" },
  WITHDRAWN: { label: "Đã hủy", className: "border-slate-200 bg-slate-100 text-slate-500" },
  EXPIRED: { label: "Đã hết hạn", className: "border-slate-200 bg-slate-100 text-slate-500" },
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const config = statusConfig[status];
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${config.className}`}>{config.label}</span>;
}
