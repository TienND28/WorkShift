import { useState } from "react";
import {
  Bookmark,
  Briefcase,
  Clock,
  Gift,
  Info,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { useAuthPrompt } from "@/features/auth/context/AuthPromptContext";
import { useAuth } from "@/hooks/useAuth";
import { chatApi } from "@/lib/api/chat.api";

export interface ShiftDetail {
  id: string;
  jobId: string;
  date: string; // ISO String
  startTime: string;
  endTime: string;
  totalSlots: number;
  assignedCount: number;
  reservedCount: number;
  salary: number;
  genderRequirement: string;
  status: string;
  isOpen: boolean;
}

export interface JobPosition {
  id: string;
  title: string;
  description: string | null;
  positionName: string;
}

export interface HomeJob {
  id: string;
  title: string;
  description: string | null;
  requirements: string | null;
  benefits: string | null;
  location: string;
  publishedAt: string;
  createdAt: string;
  organization: {
    id: string;
    name: string;
    logo: string | null;
  };
  jobs: JobPosition[];
  shiftDates: ShiftDetail[];
  saved?: boolean;
}

interface HomeJobCardProps {
  job: HomeJob;
}

// Format relative time in Vietnamese
const timeAgo = (dateStr: string) => {
  const now = new Date();
  const past = new Date(dateStr);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.max(1, Math.floor(diffMs / 60000));

  if (diffMins < 60) {
    return `${diffMins} phút trước`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return `${diffHours} giờ trước`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} ngày trước`;
};

// Format salary in table (e.g. 300000 -> 300k/8h)
const formatTableSalary = (val: number) => {
  if (val >= 1000) {
    return `${val / 1000}k/8h`;
  }
  return `${val}đ/8h`;
};

// Format standard salary (e.g. 45000 -> 45.000đ/giờ)
const formatStandardSalary = (val: number) => {
  const formatted = new Intl.NumberFormat("vi-VN").format(val);
  if (val < 100000) {
    return `${formatted}đ/giờ`;
  }
  return `${formatted}đ/ca`;
};

// Color mapping for multiple positions to match the reference image
const getThemeForIndex = (index: number) => {
  const themes = [
    { bg: "bg-[#F3EDE0]/80", text: "text-[#856404]", border: "border-[#ffeeba]" }, // Olive/gold-tan (Tạp vụ)
    { bg: "bg-[#FADBD8]/80", text: "text-[#721c24]", border: "border-[#f5c6cb]" }, // Pinkish-red (Bếp Table 88)
    { bg: "bg-[#FDEBD0]/80", text: "text-[#d35400]", border: "border-[#ffe8a1]" }, // Orange-peach (Bếp Banquet)
    { bg: "bg-[#D6EAF8]/80", text: "text-[#1b4f72]", border: "border-[#bee5eb]" }, // Light blue (Nhà hàng Table 88)
    { bg: "bg-[#E0F2F1]/80", text: "text-[#0e6251]", border: "border-[#b2dfdb]" }, // Teal (Buồng phòng)
    { bg: "bg-[#E8F8F5]/80", text: "text-[#117864]", border: "border-[#a3e4d7]" }, // Light teal (Houseman)
    { bg: "bg-[#Ebf5fb]/80", text: "text-[#2e4053]", border: "border-[#aed6f1]" }, // Sky blue (Vệ sinh hồ bơi)
    { bg: "bg-[#F5EEF8]/80", text: "text-[#5b2c6f]", border: "border-[#d7bde2]" }, // Lavender
    { bg: "bg-[#FCF3CF]/80", text: "text-[#7d6608]", border: "border-[#f9e79f]" }, // Yellow
    { bg: "bg-[#EAFAF1]/80", text: "text-[#196f3d]", border: "border-[#abebc6]" }, // Green
    { bg: "bg-[#F4F6F7]/80", text: "text-[#5d6d7e]", border: "border-[#d5dbdb]" }, // Gray
    { bg: "bg-[#FDEBE6]/80", text: "text-[#78281f]", border: "border-[#f5c6cb]" }, // Rose Peach
    { bg: "bg-[#E8F0FE]/80", text: "text-[#1a73e8]", border: "border-[#c2d7fa]" }, // Indigo
    { bg: "bg-[#FEF1E6]/80", text: "text-[#a04000]", border: "border-[#fadbd8]" }, // Light Amber
    { bg: "bg-[#E5E7EB]/80", text: "text-[#374151]", border: "border-[#d1d5db]" }, // Cool Gray
  ];
  return themes[index % themes.length];
};

export function HomeJobCard({ job }: HomeJobCardProps) {
  const { isAuthenticated } = useAuth();
  const { openAuthPrompt } = useAuthPrompt();
  const [isSaved, setIsSaved] = useState(Boolean(job.saved));
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  
  const isMultiple = job.jobs.length > 1;

  // Extract unique dates sorted chronologically
  const uniqueDates = Array.from(
    new Set(job.shiftDates.map((d) => d.date.split("T")[0]))
  ).sort();

  // Format date headers like "19-Jun"
  const formatDateHeader = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, "0");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${day}-${months[date.getMonth()]}`;
  };

  const dayName = (dateStr: string) => {
    const datePart = dateStr.slice(0, 10);
    const names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return names[new Date(`${datePart}T00:00:00`).getDay()];
  };

  // Group shifts by job position
  const positionRows = job.jobs.map((j) => {
    const jobShifts = job.shiftDates.filter((d) => d.jobId === j.id);
    const shiftGroups: { [time: string]: ShiftDetail[] } = {};
    
    jobShifts.forEach((d) => {
      const timeKey = `${d.startTime} - ${d.endTime}`;
      if (!shiftGroups[timeKey]) {
        shiftGroups[timeKey] = [];
      }
      shiftGroups[timeKey].push(d);
    });

    const salaryVal = jobShifts[0]?.salary || 0;

    return {
      jobId: j.id,
      positionName: j.title || j.positionName,
      salary: formatTableSalary(salaryVal),
      shifts: Object.entries(shiftGroups).map(([time, datesList]) => ({
        time,
        datesList,
      })),
    };
  }).filter((p) => p.shifts.length > 0);

  // Fallback avatar/logo letter
  const logoInitial = job.organization.name ? job.organization.name.charAt(0) : "N";

  const handleStartChat = async () => {
    if (!isAuthenticated) {
      openAuthPrompt({
        message: "Đăng nhập để trao đổi trực tiếp với nhà tuyển dụng.",
      });
      return;
    }

    setIsStartingChat(true);
    setActionError(null);
    try {
      const result = await chatApi.createConversation({
        type: "APPLICATION",
        contextType: "JOB_POSTING",
        contextId: job.id,
        participantUserIds: [],
        initialMessage: `Tôi quan tâm đến vị trí "${job.title}" và muốn trao đổi thêm.`,
      });
      window.dispatchEvent(
        new CustomEvent("workshift:open-chat", {
          detail: { conversationId: result.conversation._id },
        }),
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Không thể mở cuộc trò chuyện lúc này",
      );
    } finally {
      setIsStartingChat(false);
    }
  };

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#00B14F]/40 hover:shadow-md">
      {/* Header section */}
      <div className="flex items-start gap-4">
        {job.organization.logo ? (
          <img
            src={job.organization.logo}
            alt={job.organization.name}
            className="h-12 w-12 shrink-0 rounded-lg border border-slate-100 object-cover bg-slate-50"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#0A4B3E]/10 text-lg font-bold text-[#0A4B3E] border border-[#0A4B3E]/20">
            {logoInitial}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold leading-7 text-slate-900 hover:text-[#009643] transition cursor-pointer">
                {job.title}
              </h2>
              <p className="mt-0.5 text-sm font-semibold text-slate-600">
                {job.organization.name}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsSaved(!isSaved)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#009643]"
              aria-label={isSaved ? "Bỏ lưu công việc" : "Lưu công việc"}
            >
              <Bookmark
                className="h-5.5 w-5.5 transition-transform active:scale-90"
                fill={isSaved ? "#00B14F" : "none"}
                stroke={isSaved ? "#00B14F" : "currentColor"}
              />
            </button>
          </div>

          {/* Subheader info: location, posted time */}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {timeAgo(job.publishedAt || job.createdAt)}
            </span>
          </div>

          {/* Body Section */}
          <div className="mt-4">
            {isMultiple ? (
              /* Display multiple position casual table */
              <div className="w-full overflow-hidden rounded-lg border border-slate-300">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-slate-700 text-white">
                        <th className="px-4 py-2.5 text-center text-xs font-bold border-r border-slate-600 whitespace-nowrap min-w-[120px]">
                          Bộ phận
                        </th>
                        <th className="px-3 py-2.5 text-center text-xs font-bold border-r border-slate-600 whitespace-nowrap min-w-[100px]">
                          Ca
                        </th>
                        {uniqueDates.map((dateStr) => (
                          <th
                            key={dateStr}
                            className="px-2 py-2 text-center border-r border-slate-600 whitespace-nowrap min-w-[65px]"
                          >
                            <p className="text-[10px] font-bold opacity-60">{dayName(dateStr)}</p>
                            <p className="text-xs font-bold">{formatDateHeader(dateStr)}</p>
                          </th>
                        ))}
                        <th className="px-4 py-2.5 text-center text-xs font-bold whitespace-nowrap min-w-[100px]">
                          Mức lương
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {positionRows.map((pos, posIdx) => {
                        const theme = getThemeForIndex(posIdx);

                        return pos.shifts.map((shift, shiftIdx) => (
                          <tr
                            key={`${pos.jobId}-${shift.time}`}
                            className={`${theme.bg} border-b border-slate-300 hover:bg-slate-50/50 transition-colors`}
                          >
                            {shiftIdx === 0 && (
                              <td
                                rowSpan={pos.shifts.length}
                                className={`px-4 py-3 text-sm font-bold text-slate-800 border-r border-slate-300 align-middle text-center`}
                              >
                                {pos.positionName}
                              </td>
                            )}
                            <td className="px-3 py-3 text-xs font-semibold text-slate-700 border-r border-slate-300 text-center whitespace-nowrap">
                              {shift.time}
                            </td>
                            {uniqueDates.map((dateStr) => {
                              const matched = shift.datesList.find(
                                (d) => d.date.split("T")[0] === dateStr
                              );
                              return (
                                <td
                                  key={dateStr}
                                  className="px-2 py-3 text-sm font-bold text-slate-800 border-r border-slate-300 text-center"
                                >
                                  {matched && matched.totalSlots > 0 ? (
                                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#00B14F]/10 text-[#009643] text-xs font-extrabold">
                                      {matched.totalSlots}
                                    </span>
                                  ) : (
                                    ""
                                  )}
                                </td>
                              );
                            })}
                            {shiftIdx === 0 && (
                              <td
                                rowSpan={pos.shifts.length}
                                className="px-4 py-3 text-sm font-extrabold text-slate-900 text-center align-middle"
                              >
                                {pos.salary}
                              </td>
                            )}
                          </tr>
                        ));
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Display single position card */
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-800 text-[15px] inline-flex items-center gap-1.5">
                      <Briefcase className="h-4 w-4 text-[#00B14F]" />
                      Vị trí tuyển dụng: {job.jobs[0]?.title || job.jobs[0]?.positionName || job.title}
                    </h3>
                    {job.shiftDates.length > 0 && (
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        Ca làm việc:{" "}
                        <span className="font-semibold text-slate-800">
                          {job.shiftDates[0].startTime} - {job.shiftDates[0].endTime}
                        </span>{" "}
                        ngày{" "}
                        <span className="font-semibold text-slate-800">
                          {new Date(job.shiftDates[0].date).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                          })}
                        </span>
                      </p>
                    )}
                  </div>
                  {job.shiftDates.length > 0 && (
                    <div className="shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#00B14F]/10 px-3 py-1.5 text-sm font-extrabold text-[#009643]">
                        {formatStandardSalary(job.shiftDates[0].salary)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Additional details: description, requirements, benefits */}
          {(job.description || job.requirements || job.benefits) && (
            <div className="mt-4 space-y-3.5 border-t border-slate-100 pt-4">
              {job.description && (
                <div className="text-sm text-slate-700 leading-relaxed">
                  <p>{job.description}</p>
                </div>
              )}

              <div className="grid gap-3.5 md:grid-cols-2">
                {job.requirements && (
                  <div className="rounded-lg border border-slate-100 p-3 bg-white">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Info className="h-3.5 w-3.5 text-[#00B14F]" />
                      Yêu cầu công việc
                    </h4>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {job.requirements}
                    </p>
                  </div>
                )}

                {job.benefits && (
                  <div className="rounded-lg border border-slate-100 p-3 bg-white">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Gift className="h-3.5 w-3.5 text-[#009643]" />
                      Quyền lợi được hưởng
                    </h4>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {job.benefits}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {actionError ? (
            <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {actionError}
            </p>
          ) : null}

          {/* Feed interactions instructions (clean, Notion-style action badge) */}
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-[11px] text-slate-400 font-semibold italic flex items-center gap-1">
              * Để ứng tuyển các ca làm, vui lòng nhấp vào chi tiết bài tuyển dụng.
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleStartChat}
                disabled={isStartingChat}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#00B14F] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#009643] active:bg-[#0A4B3E] disabled:bg-slate-200 disabled:text-slate-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {isStartingChat ? "Đang mở..." : "Trao đổi"}
              </button>
              <button
                type="button"
                className="rounded-md border border-[#00B14F] px-4 py-1.5 text-xs font-bold text-[#00B14F] transition hover:bg-[#E8F8EF]"
              >
                Xem chi tiết
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
