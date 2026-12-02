import { CalendarDays, MapPin, MessageCircle } from "lucide-react";
import { ApplicationStatusBadge } from "@/features/applications/components/ApplicationStatusBadge";
import type { WorkerApplication } from "@/features/applications/types/application.types";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export function ApplicationCard({ application }: { application: WorkerApplication }) {
  const organization = application.organizationId;
  const posting = application.jobPostingId;
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-900">{posting.title}</h2>
          <p className="mt-1 text-sm font-semibold text-slate-600">{organization.name}</p>
          {posting.location?.address && <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{posting.location.address}</p>}
        </div>
        <ApplicationStatusBadge status={application.status} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {application.shiftDateIds.map((shift) => (
          <div key={shift._id} className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-slate-700"><CalendarDays className="h-4 w-4 text-[#009643]" />{new Date(shift.date).toLocaleDateString("vi-VN")}</p>
            <p className="mt-1 text-slate-600">{shift.startTime} – {shift.endTime} · {money.format(shift.salary)}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">Ứng tuyển {new Date(application.appliedAt).toLocaleDateString("vi-VN")}</span>
        {application.conversationId && (
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("workshift:open-chat", { detail: { conversationId: application.conversationId } }))} className="inline-flex items-center gap-1.5 rounded-md border border-[#00B14F] px-3 py-1.5 text-xs font-bold text-[#009643] hover:bg-[#E8F8EF]"><MessageCircle className="h-3.5 w-3.5" />Mở trao đổi</button>
        )}
      </div>
    </article>
  );
}
