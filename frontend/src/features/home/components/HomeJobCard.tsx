import { getThemeForIndex } from "@/lib/ui/position-theme";
import { Modal } from "@/components/admin/Modal";
import { WorkerBasicsForm } from "@/features/onboarding/components/WorkerBasicsForm";
import { hasWorkerBasics } from "@/features/auth/lib/worker-basics";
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
import { useAuthPrompt } from "@/features/auth/hooks/useAuthPrompt";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/context/ToastContext";
import { chatApi } from "@/lib/api/chat.api";
import { useNavigate } from "react-router-dom";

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

const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const isPastShift = (dateStr: string, startTime: string) => {
  const dateKey = dateStr.slice(0, 10);
  if (dateKey < getLocalDateKey()) return true;
  if (dateKey > getLocalDateKey()) return false;
  const [hour, minute] = startTime.split(":").map(Number);
  const startAt = new Date();
  startAt.setHours(hour ?? 0, minute ?? 0, 0, 0);
  return startAt <= new Date();
};

// Color mapping for multiple positions to match the reference image

export function HomeJobCard({ job }: HomeJobCardProps) {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [showBasics, setShowBasics] = useState(false);
  const [basicsSaving, setBasicsSaving] = useState(false);
  const { openAuthPrompt } = useAuthPrompt();
  const [isSaved, setIsSaved] = useState(Boolean(job.saved));
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [selectedShiftIds, setSelectedShiftIds] = useState<string[]>([]);

  const { showError, showWarning } = useToast();

  const toggleShiftSelection = (shiftId: string) => {
    if (selectedShiftIds.includes(shiftId)) {
      setSelectedShiftIds((prev) => prev.filter((id) => id !== shiftId));
      return;
    }

    const targetShift = job.shiftDates.find((s) => s.id === shiftId);
    if (
      !targetShift ||
      isPastShift(targetShift.date, targetShift.startTime) ||
      !targetShift.isOpen ||
      targetShift.assignedCount + targetShift.reservedCount >=
        targetShift.totalSlots
    )
      return;

    const targetDateStr = targetShift.date.split("T")[0];

    for (const curId of selectedShiftIds) {
      const curShift = job.shiftDates.find((s) => s.id === curId);
      if (curShift) {
        const curDateStr = curShift.date.split("T")[0];
        if (curDateStr === targetDateStr) {
          const msg = "Mỗi ngày bạn chỉ được đăng ký tối đa 1 ca làm việc!";
          showWarning(msg, "Đăng ký ca trùng ngày");
          return;
        }
      }
    }

    setSelectedShiftIds((prev) => [...prev, shiftId]);
  };

  const isMultiple = job.jobs.length > 1;

  // Extract unique dates sorted chronologically
  const uniqueDates = Array.from(
    new Set(job.shiftDates.map((d) => d.date.split("T")[0])),
  ).sort();

  // Format date headers like "19-Jun"
  const formatDateHeader = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, "0");
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return `${day}-${months[date.getMonth()]}`;
  };

  const dayName = (dateStr: string) => {
    const datePart = dateStr.slice(0, 10);
    const names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return names[new Date(`${datePart}T00:00:00`).getDay()];
  };

  // Group shifts by job position
  const positionRows = job.jobs
    .map((j) => {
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
    })
    .filter((p) => p.shifts.length > 0);

  // Fallback avatar/logo letter
  const logoInitial = job.organization.name
    ? job.organization.name.charAt(0)
    : "N";

  const handleStartChat = async () => {
    if (!isAuthenticated) {
      openAuthPrompt({
        message:
          "Đăng nhập để ứng tuyển và trao đổi trực tiếp với nhà tuyển dụng.",
      });
      return;
    }

    if (selectedShiftIds.length === 0) {
      showWarning(
        "Vui lòng chọn ít nhất một ca làm việc để ứng tuyển.",
        "Chưa chọn ca làm việc",
      );
      return;
    }

    if (!user?.profileTypes.includes("WORKER")) {
      showWarning(
        "Vui lòng sử dụng tài khoản người lao động để ứng tuyển.",
        "Vai trò tài khoản",
      );
      return;
    }
    if (!hasWorkerBasics(user)) {
      setShowBasics(true);
      return;
    }
    await submitApplication();
  };

  const submitApplication = async () => {
    setIsStartingChat(true);
    try {
      const selectedShifts = job.shiftDates.filter((s) =>
        selectedShiftIds.includes(s.id),
      );

      const selectedShiftsInfo = selectedShifts
        .map((s) => {
          const position = job.jobs.find((j) => j.id === s.jobId);
          const posName = position
            ? position.title || position.positionName
            : job.title;
          const dateFormatted = new Date(s.date).toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });
          return `- Vị trí: ${posName} (Ca: ${s.startTime} - ${s.endTime}, Ngày: ${dateFormatted})`;
        })
        .join("\n");

      const messageContent = `Tôi muốn ứng tuyển các ca làm việc sau cho bài đăng "${job.title}":\n${selectedShiftsInfo}`;

      const result = await chatApi.createConversation({
        type: "APPLICATION",
        contextType: "JOB_POSTING",
        contextId: job.id,
        participantUserIds: [],
        initialMessage: messageContent,
        shiftIds: selectedShiftIds,
      });
      window.dispatchEvent(
        new CustomEvent("workshift:open-chat", {
          detail: { conversationId: result.conversation._id },
        }),
      );
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "Không thể gửi yêu cầu ứng tuyển lúc này",
        "Không thể ứng tuyển",
      );
    } finally {
      setIsStartingChat(false);
    }
  };

  return (
    <>
      <Modal
        open={showBasics}
        title="Hoàn tất thông tin để ứng tuyển"
        onClose={() => {
          if (!basicsSaving) setShowBasics(false);
        }}
        className="!p-6 sm:!p-8 max-h-[90dvh] overflow-y-auto"
      >
        <WorkerBasicsForm
          onSavingChange={setBasicsSaving}
          label="Lưu và gửi ứng tuyển"
          onComplete={() => {
            setShowBasics(false);
            void submitApplication();
          }}
        />
      </Modal>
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
                              <p className="text-[10px] font-bold opacity-60">
                                {dayName(dateStr)}
                              </p>
                              <p className="text-xs font-bold">
                                {formatDateHeader(dateStr)}
                              </p>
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
                                const matchedShifts = shift.datesList.filter(
                                  (d) => d.date.split("T")[0] === dateStr,
                                );
                                return (
                                  <td
                                    key={dateStr}
                                    className="px-1 py-2 text-sm border-r border-slate-300 text-center align-middle"
                                  >
                                    <div className="flex flex-col items-center gap-1 justify-center min-h-[32px]">
                                      {matchedShifts.map((m) => {
                                        const remaining = Math.max(
                                          0,
                                          m.totalSlots - m.assignedCount,
                                        );
                                        const isPast = isPastShift(
                                          m.date,
                                          m.startTime,
                                        );
                                        const isFull =
                                          remaining === 0 || !m.isOpen;
                                        let bgClass =
                                          "bg-slate-50 border-slate-200 text-slate-600";
                                        let label = "";

                                        if (m.genderRequirement === "MALE") {
                                          bgClass =
                                            "bg-blue-50 border-blue-200 text-blue-600";
                                          label = " Nam";
                                        } else if (
                                          m.genderRequirement === "FEMALE"
                                        ) {
                                          bgClass =
                                            "bg-rose-50 border-rose-200 text-rose-600";
                                          label = " Nữ";
                                        }

                                        if (remaining === 0) {
                                          bgClass =
                                            "bg-[#EAF8F0] border-[#BDEBD0] text-[#009643]";
                                        }

                                        const isSelected =
                                          selectedShiftIds.includes(m.id);

                                        return (
                                          <button
                                            key={m.id}
                                            type="button"
                                            onClick={() =>
                                              toggleShiftSelection(m.id)
                                            }
                                            disabled={isPast || isFull}
                                            className={`w-full py-1.5 px-2 rounded-lg border text-center transition-all duration-150 select-none flex items-center justify-center gap-1.5 text-xs font-extrabold ${
                                              isPast || isFull
                                                ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                                                : isSelected
                                                  ? "bg-action text-white border-[#00B14F] ring-2 ring-[#00B14F]/30 shadow-sm"
                                                  : `${bgClass} cursor-pointer hover:border-[#00B14F] hover:bg-slate-100 active:scale-95`
                                            }`}
                                            title={
                                              isPast
                                                ? "Ca đã bắt đầu"
                                                : isFull
                                                  ? "Ca đã đủ người"
                                                  : m.genderRequirement ===
                                                      "MALE"
                                                    ? "Nam"
                                                    : m.genderRequirement ===
                                                        "FEMALE"
                                                      ? "Nữ"
                                                      : "Chung"
                                            }
                                          >
                                            <span>
                                              {remaining}
                                              {label}
                                            </span>
                                          </button>
                                        );
                                      })}
                                      {matchedShifts.length === 0 && (
                                        <span className="text-slate-300 text-xs select-none">
                                          —
                                        </span>
                                      )}
                                    </div>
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
                  <div className="flex flex-col gap-3">
                    <div>
                      <h3 className="font-bold text-slate-800 text-[15px] inline-flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4 text-[#00B14F]" />
                        Vị trí tuyển dụng:{" "}
                        {job.jobs[0]?.title ||
                          job.jobs[0]?.positionName ||
                          job.title}
                      </h3>
                    </div>

                    {job.shiftDates.length > 0 && (
                      <div className="mt-1">
                        <p className="text-xs font-semibold text-slate-500 mb-2">
                          Chọn ca muốn ứng tuyển:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {job.shiftDates.map((s) => {
                            const isSelected = selectedShiftIds.includes(s.id);
                            const remaining = Math.max(
                              0,
                              s.totalSlots - s.assignedCount,
                            );
                            const isPast = isPastShift(s.date, s.startTime);
                            const isFull = remaining === 0 || !s.isOpen;
                            let bgClass =
                              "bg-slate-50 border-slate-200 text-slate-600";
                            let label = "";

                            if (s.genderRequirement === "MALE") {
                              bgClass =
                                "bg-blue-50 border-blue-200 text-blue-600";
                              label = " Nam";
                            } else if (s.genderRequirement === "FEMALE") {
                              bgClass =
                                "bg-rose-50 border-rose-200 text-rose-600";
                              label = " Nữ";
                            }

                            if (remaining === 0) {
                              bgClass =
                                "bg-[#EAF8F0] border-[#BDEBD0] text-[#009643]";
                            }

                            const dateStr = new Date(s.date).toLocaleDateString(
                              "vi-VN",
                              {
                                day: "2-digit",
                                month: "2-digit",
                              },
                            );

                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => toggleShiftSelection(s.id)}
                                disabled={isPast || isFull}
                                title={
                                  isPast
                                    ? "Ca đã bắt đầu"
                                    : isFull
                                      ? "Ca đã đủ người"
                                      : undefined
                                }
                                className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all duration-200 min-w-[130px] flex-1 ${
                                  isPast || isFull
                                    ? "cursor-not-allowed border-slate-200 bg-slate-100"
                                    : isSelected
                                      ? "bg-action/10 border-[#00B14F] ring-2 ring-[#00B14F]/20 text-[#0A4B3E]"
                                      : "cursor-pointer bg-white border-slate-200 hover:border-[#00B14F] active:scale-95"
                                }`}
                              >
                                <div className="flex items-center justify-between w-full gap-1">
                                  <span
                                    className={`text-xs font-bold ${isPast ? "text-slate-400" : "text-slate-800"}`}
                                  >
                                    {s.startTime} - {s.endTime}
                                  </span>
                                  {isSelected && (
                                    <span className="w-2 h-2 rounded-full bg-action" />
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] font-medium mt-0.5 ${isPast ? "text-slate-400" : "text-slate-500"}`}
                                >
                                  Ngày {dateStr}
                                </span>
                                <div className="mt-1 flex items-center justify-between w-full gap-2">
                                  <span
                                    className={`inline-flex px-1 py-0.5 rounded border text-[9px] font-extrabold ${isPast ? "border-slate-200 bg-slate-200 text-slate-400" : bgClass}`}
                                  >
                                    {remaining}
                                    {label}
                                  </span>
                                  <span
                                    className={`text-[10px] font-extrabold ${isPast ? "text-slate-400" : "text-[#009643]"}`}
                                  >
                                    {formatStandardSalary(s.salary)}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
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

            {/* Feed interactions instructions (clean, Notion-style action badge) */}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-[11px] text-slate-400 font-semibold italic flex items-center gap-1">
                * Vui lòng chọn các ca ở trên, sau đó nhấn Ứng tuyển để gửi
                thông tin cho nhà tuyển dụng.
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleStartChat}
                  disabled={isStartingChat}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-action px-4 py-1.5 text-xs font-bold text-white transition hover:bg-action-hover active:bg-[#0A4B3E] disabled:bg-slate-200 disabled:text-slate-500"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {isStartingChat
                    ? "Đang gửi..."
                    : `Ứng tuyển ${selectedShiftIds.length > 0 ? `(${selectedShiftIds.length})` : ""}`}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/jobs/casual/${job.id}`)}
                  className="rounded-xl border border-[#00B14F] px-4 py-1.5 text-xs font-bold text-[#00B14F] transition hover:bg-[#E8F8EF]"
                >
                  Xem chi tiết
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    </>
  );
}
