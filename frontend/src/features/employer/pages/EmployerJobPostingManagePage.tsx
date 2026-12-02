import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BadgePercent,
  Calendar,
  Check,
  Clock,
  Loader2,
  MessageSquareText,
  UserCheck,
  Users,
  Pencil,
  Undo2,
} from "lucide-react";
import { EmployerSidebar } from "@/components/layout/EmployerSidebar";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { chatApi, type ConversationListItem } from "@/lib/api/chat.api";
import { employerApi } from "@/lib/api/employer.api";
import { jobPostingApi } from "@/lib/api/job-posting.api";
import { organizationApi } from "@/lib/api/organization.api";

interface ShiftDateInfo {
  id: string;
  jobId: string;
  date: string;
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

interface JobPostingDetail {
  id: string;
  title: string;
  description: string | null;
  status: string;
  createdAt: string;
  jobs: Array<{
    id: string;
    title: string;
    position: { name: string } | null;
  }>;
  shiftDates: ShiftDateInfo[];
}

function getDisplayName(user: { fullName?: string; username?: string; email?: string } | undefined) {
  if (!user) return "Ứng viên";
  return user.fullName || user.username || user.email || "Ứng viên";
}

// ─── ShiftCalendarGrid ───────────────────────────────────────────────────────

interface ShiftCalendarGridProps {
  detail: JobPostingDetail;
  shiftDates: ShiftDateInfo[];
  editingShifts: Record<string, { totalSlots: number; assignedCount: number; saving: boolean; success: boolean; error: string }>;
  onShiftChange: (id: string, field: "totalSlots" | "assignedCount", value: number) => void;
  onUpdateShift: (id: string) => Promise<void>;
  formatCurrency: (n: number) => string;
}

function ShiftCalendarGrid({
  detail,
  shiftDates,
  editingShifts,
  onShiftChange,
  onUpdateShift,
  formatCurrency,
}: ShiftCalendarGridProps) {
  const [activeEditCell, setActiveEditCell] = useState<string | null>(null);

  // Build sorted unique date list
  const sortedDates = useMemo(() => {
    const set = new Set(shiftDates.map((s) => s.date));
    return [...set].sort();
  }, [shiftDates]);

  // Build rows grouped by job
  interface RowKey { jobId: string; startTime: string; endTime: string; salary: number }
  const groupedRows = useMemo(() => {
    const groups = new Map<string, RowKey[]>();
    const order: string[] = [];

    shiftDates.forEach((s) => {
      if (!groups.has(s.jobId)) {
        groups.set(s.jobId, []);
        order.push(s.jobId);
      }
      
      const jobGroup = groups.get(s.jobId)!;
      if (!jobGroup.some(r => r.startTime === s.startTime && r.endTime === s.endTime)) {
        jobGroup.push({ jobId: s.jobId, startTime: s.startTime, endTime: s.endTime, salary: s.salary });
      }
    });

    return order.map((jobId) => {
      const rows = groups.get(jobId)!;
      rows.sort((a, b) => a.startTime.localeCompare(b.startTime));
      return {
        jobId,
        rows
      };
    });
  }, [shiftDates]);

  // Quick lookup: (jobId, date, startTime, endTime) -> shifts array
  const shiftLookup = useMemo(() => {
    const m = new Map<string, ShiftDateInfo[]>();
    shiftDates.forEach((s) => {
      const key = `${s.jobId}|${s.date}|${s.startTime}|${s.endTime}`;
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(s);
    });
    return m;
  }, [shiftDates]);

  // Row background colors per jobId (matches feed rowColors palette)
  const jobColorMap = useMemo(() => {
    const palette = [
      "rgba(243, 237, 224, 0.8)", // Soft beige
      "rgba(250, 219, 216, 0.8)", // Soft pink
      "rgba(253, 235, 208, 0.8)", // Soft orange
      "rgba(214, 234, 248, 0.8)", // Soft blue
      "rgba(224, 242, 241, 0.8)", // Soft teal
      "rgba(232, 248, 245, 0.8)", // Soft mint
      "rgba(235, 245, 251, 0.8)", // Soft sky
      "rgba(245, 238, 248, 0.8)", // Soft lavender
      "rgba(252, 243, 207, 0.8)", // Soft yellow
      "rgba(234, 250, 241, 0.8)", // Soft green
      "rgba(244, 246, 247, 0.8)", // Soft gray/silver
      "rgba(253, 235, 230, 0.8)", // Soft rose peach
      "rgba(232, 240, 254, 0.8)", // Soft indigo
      "rgba(254, 237, 222, 0.8)", // Soft light amber
      "rgba(229, 231, 235, 0.8)", // Soft cool gray
    ];
    const map = new Map<string, string>();
    detail.jobs.forEach((j, i) => { map.set(j.id, palette[i % palette.length]); });
    return map;
  }, [detail.jobs]);

  const shortDate = (dateStr: string) => {
    // Extract YYYY-MM-DD only, in case dateStr includes a time or timezone
    const datePart = dateStr.slice(0, 10);
    return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" }).format(new Date(`${datePart}T00:00:00`));
  };

  const dayName = (dateStr: string) => {
    const datePart = dateStr.slice(0, 10);
    const names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return names[new Date(`${datePart}T00:00:00`).getDay()];
  };

  const handleBlurSave = (shiftId: string, shift: ShiftDateInfo) => {
    const edit = editingShifts[shiftId];
    setActiveEditCell(null);
    if (!edit) return;
    const hasChanges = edit.totalSlots !== shift.totalSlots || edit.assignedCount !== shift.assignedCount;
    if (hasChanges && !edit.error && !edit.saving) {
      void onUpdateShift(shiftId);
    }
  };

  const handleKeyDownSave = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      (e.target as HTMLInputElement).blur();
    } else if (e.key === "Escape") {
      setActiveEditCell(null);
    }
  };

  if (shiftDates.length === 0) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-5 w-5 text-[#009643]" />
          <h3 className="text-base font-bold text-slate-900">Chi tiết ca làm việc</h3>
        </div>
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          Chưa có ca làm việc nào được tạo cho bài đăng này.
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[#009643]" />
          <h3 className="text-base font-bold text-slate-900">Chi tiết ca làm việc</h3>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#009643]" />
            Đủ chỉ tiêu
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            Chưa đủ
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Đang chờ duyệt
          </span>
          <span className="text-slate-400 ml-1">Hover ô để chỉnh số</span>
        </div>
      </div>

      {/* Grid — same structure as JobPostingCreatePage */}
      <div className="overflow-x-auto">
        <table className="min-w-[800px] border-collapse text-sm">
          <thead>
            <tr className="bg-slate-700 text-white">
              <th className="w-[180px] min-w-[180px] border border-slate-500 px-3 py-2.5 text-left bg-slate-700">
                Bộ phận
              </th>
              <th className="w-[120px] min-w-[120px] border border-slate-500 px-3 py-2.5 text-left bg-slate-700">
                Ca
              </th>
              {sortedDates.map((date) => (
                <th key={date} className="min-w-[90px] border border-slate-500 px-2 py-2.5 text-center bg-slate-700">
                  <p className="text-[10px] font-bold opacity-60">{dayName(date)}</p>
                  <p className="text-xs font-bold">{shortDate(date)}</p>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {groupedRows.map(({ jobId, rows: subRows }) => {
              const job = detail.jobs.find((j) => j.id === jobId);
              const jobTitle = job?.title ?? "Ca làm việc";
              const rowBgColor = jobColorMap.get(jobId) ?? "rgba(255,255,255,1)";

              return subRows.map((row, shiftIndex) => (
                <tr
                  key={`${row.jobId}|${row.startTime}|${row.endTime}`}
                  style={{ "--row-bg": rowBgColor } as React.CSSProperties}
                  className="group text-slate-900"
                >
                  {shiftIndex === 0 && (
                    <td
                      rowSpan={subRows.length}
                      className="border border-slate-300 p-2 align-middle w-[180px] min-w-[180px] bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                    >
                      <p className="font-extrabold text-[#0A4B3E] text-xs truncate" title={jobTitle}>
                        {jobTitle}
                      </p>
                    </td>
                  )}
                  
                  <td
                    className="border border-slate-300 p-2 align-middle w-[120px] min-w-[120px] bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                  >
                    <p className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                      <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                      {row.startTime} - {row.endTime}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{formatCurrency(row.salary)}/ca</p>
                  </td>

                  {/* Date cells — hover-to-edit identical to feed */}
                  {/* Date cells — hover-to-edit identical to feed */}
                  {sortedDates.map((date) => {
                    const matchedShifts = shiftLookup.get(`${row.jobId}|${date}|${row.startTime}|${row.endTime}`) || [];

                    if (matchedShifts.length === 0) {
                      return (
                        <td key={date} className="border border-slate-300 p-1 text-center align-middle bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors">
                          <span className="text-slate-300 text-xs select-none">—</span>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={date}
                        className="w-[90px] min-w-[90px] border border-slate-300 p-1 align-middle text-center bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                      >
                        <div className="flex flex-col gap-1.5 py-1 justify-center items-center">
                          {matchedShifts.map((shift) => {
                            const editState = editingShifts[shift.id];
                            const totalSlots = editState?.totalSlots ?? shift.totalSlots;
                            const assignedCount = editState?.assignedCount ?? shift.assignedCount;
                            const remainingCount = Math.max(0, totalSlots - assignedCount);
                            const isSaving = editState?.saving ?? false;
                            const isSuccess = editState?.success ?? false;

                            let bgClass = "bg-slate-50 border-slate-200 text-slate-600";
                            let label = "";
                            if (shift.genderRequirement === "MALE") {
                              bgClass = "bg-blue-50 border-blue-200 text-blue-600";
                              label = " Nam";
                            } else if (shift.genderRequirement === "FEMALE") {
                              bgClass = "bg-rose-50 border-rose-200 text-rose-600";
                              label = " Nữ";
                            }
                            if (remainingCount === 0) {
                              bgClass = "bg-[#EAF8F0] border-[#BDEBD0] text-[#009643]";
                            }

                            return (
                              <div key={shift.id} className="group/cell w-full min-h-[30px] flex flex-col justify-center items-center relative">
                                {/* Reading state — pills, hidden when editing */}
                                <div className={`flex flex-col items-center gap-1 w-full ${activeEditCell === shift.id ? 'hidden' : 'flex'}`}>
                                  <div className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border flex items-center justify-center gap-0.5 ${bgClass}`}>
                                    {isSaving ? (
                                      <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                    ) : isSuccess ? (
                                      <Check className="h-2.5 w-2.5 text-[#009643]" />
                                    ) : (
                                      <span>{remainingCount}{label}</span>
                                    )}
                                  </div>
                                  {shift.reservedCount > 0 && (
                                    <div className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border bg-amber-50 border-amber-200 text-amber-600 flex items-center gap-0.5">
                                      <span>+{shift.reservedCount}</span>
                                    </div>
                                  )}

                                  {/* Pencil Button on hover */}
                                  <button
                                    type="button"
                                    onClick={() => setActiveEditCell(shift.id)}
                                    className="hidden group-hover/cell:flex absolute top-0.5 right-0.5 h-5 w-5 bg-white border border-slate-200 rounded-md items-center justify-center text-slate-500 hover:text-[#00B14F] hover:border-[#00B14F] shadow-sm z-10 transition-colors"
                                    title="Chỉnh sửa cần tuyển thêm"
                                  >
                                    <Pencil className="h-2.5 w-2.5" />
                                  </button>
                                </div>

                                {/* Edit state — shown when activeEditCell matches */}
                                <div className={`flex-col items-center gap-1 w-full ${activeEditCell === shift.id ? 'flex' : 'hidden'}`}>
                                  <div className="flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      onMouseDown={(e) => { e.preventDefault(); onShiftChange(shift.id, "totalSlots", assignedCount + Math.max(0, remainingCount - 1)); }}
                                      className="h-4 w-4 rounded border border-slate-200 bg-white text-slate-500 text-[10px] font-bold hover:bg-slate-100 hover:text-slate-800 flex items-center justify-center leading-none"
                                    >−</button>
                                    <label
                                      className={`w-8 h-5 rounded-md border transition-all flex items-center justify-center cursor-pointer ${bgClass}`}
                                      title="Cần tuyển thêm"
                                    >
                                      <input
                                        type="number"
                                        autoFocus={activeEditCell === shift.id}
                                        min={0}
                                        value={remainingCount}
                                        placeholder="0"
                                        onChange={(e) => onShiftChange(shift.id, "totalSlots", assignedCount + Math.max(0, parseInt(e.target.value) || 0))}
                                        onBlur={() => handleBlurSave(shift.id, shift)}
                                        onKeyDown={(e) => handleKeyDownSave(e)}
                                        disabled={isSaving}
                                        className="p-0 w-full h-full bg-transparent text-center text-[10px] font-extrabold outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none select-all text-inherit placeholder:text-slate-400 placeholder:font-bold"
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onMouseDown={(e) => { e.preventDefault(); onShiftChange(shift.id, "totalSlots", assignedCount + remainingCount + 1); }}
                                      className="h-4 w-4 rounded border border-slate-200 bg-white text-slate-500 text-[10px] font-bold hover:bg-slate-100 hover:text-slate-800 flex items-center justify-center leading-none"
                                    >+</button>
                                  </div>
                                  {editState?.error && (
                                    <p className="text-[7px] text-red-500 font-semibold leading-tight text-center px-1">{editState.error}</p>
                                  )}
                                </div>

                              </div>
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}


export function EmployerJobPostingManagePage() {
  const { postingId } = useParams<{ postingId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [organizationId, setOrganizationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<JobPostingDetail | null>(null);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [positionFilter, setPositionFilter] = useState<string>("ALL");
  const [workerJobMap, setWorkerJobMap] = useState<Map<string, string[]>>(new Map());
  const [error, setError] = useState("");
  const [editingShifts, setEditingShifts] = useState<
    Record<
      string,
      {
        totalSlots: number;
        assignedCount: number;
        saving: boolean;
        success: boolean;
        error: string;
      }
    >
  >({});
  const [initialShiftDates, setInitialShiftDates] = useState<any[] | null>(null);
  const [isUndoing, setIsUndoing] = useState(false);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!postingId) return;

      try {
        const orgs = await organizationApi.listMine();
        const profile = await employerApi.getProfile().catch(() => null);
        const defaultOrg = profile?.defaultOrganizationId ?? orgs[0]?.id ?? "";

        if (!defaultOrg) {
          throw new Error("Không tìm thấy tổ chức hoạt động.");
        }

        if (!mounted) return;

        setOrganizationId(defaultOrg);
        await Promise.all([loadDetail(defaultOrg), loadApplicants()]);
      } catch (err: any) {
        if (mounted) {
          setError(err.message || "Không thể tải dữ liệu bài đăng.");
          setLoading(false);
        }
      }
    };

    void init();

    return () => {
      mounted = false;
    };
  }, [postingId]);

  const loadAllSlots = async (orgId: string, postId: string, shiftDates: ShiftDateInfo[]) => {
    try {
      const promises = shiftDates.map((sd) =>
        jobPostingApi.listSlots(orgId, postId, sd.id).catch(() => [])
      );
      const results = await Promise.all(promises);

      const newMap = new Map<string, string[]>();
      results.forEach((slots) => {
        (slots || []).forEach((slot: any) => {
          if (slot.workerId && slot.jobId) {
            const wId = typeof slot.workerId === "object" ? slot.workerId._id || slot.workerId.id : slot.workerId;
            const jId = typeof slot.jobId === "object" ? slot.jobId._id || slot.jobId.id : slot.jobId;
            if (wId && jId) {
              const existing = newMap.get(wId) || [];
              if (!existing.includes(jId)) {
                newMap.set(wId, [...existing, jId]);
              }
            }
          }
        });
      });
      setWorkerJobMap(newMap);
    } catch (err) {
      console.error("Failed to load slots for mapping:", err);
    }
  };

  const loadDetail = async (orgId: string) => {
    if (!postingId) return;

    try {
      const data = await jobPostingApi.getDetail(orgId, postingId);
      setDetail(data as unknown as JobPostingDetail);
      
      setInitialShiftDates((prev) => prev === null ? (data.shiftDates || []) : prev);

      const editState: typeof editingShifts = {};
      (data.shiftDates || []).forEach((sd: any) => {
        editState[sd.id] = {
          totalSlots: sd.totalSlots,
          assignedCount: sd.assignedCount,
          saving: false,
          success: false,
          error: "",
        };
      });
      setEditingShifts(editState);

      // Load slots to map workers to positions
      void loadAllSlots(orgId, postingId, data.shiftDates || []);
    } catch (err: any) {
      setError("Không thể tải chi tiết bài đăng hoặc ca làm việc.");
    } finally {
      setLoading(false);
    }
  };

  const loadApplicants = async () => {
    if (!postingId) return;

    try {
      const data = await chatApi.listConversations();
      const related = (data || []).filter((item) => {
        const conversation = item.conversation;
        return (
          conversation.contextType === "JOB_POSTING" &&
          conversation.contextId === postingId &&
          conversation.type === "APPLICATION"
        );
      });

      setConversations(related);
      if (related.length > 0) {
        setSelectedConversationId(related[0].conversation._id);
      } else {
        setSelectedConversationId(null);
      }
    } catch (err: any) {
      setError((prev) => prev || "Không thể tải danh sách ứng viên đang trao đổi.");
    }
  };

  const handleSelectApplicant = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    window.dispatchEvent(
      new CustomEvent("workshift:open-chat", {
        detail: { conversationId },
      })
    );
  };

  const handleShiftChange = (
    shiftId: string,
    field: "totalSlots" | "assignedCount",
    value: number,
  ) => {
    setEditingShifts((prev) => {
      const current = prev[shiftId] || {
        totalSlots: 1,
        assignedCount: 0,
        saving: false,
        success: false,
        error: "",
      };

      const updated = { ...current, [field]: value, success: false, error: "" };

      if (field === "assignedCount" && value > updated.totalSlots) {
        updated.error = "Đã tuyển không được vượt quá số lượng cần tuyển.";
      } else if (field === "totalSlots" && updated.assignedCount > value) {
        updated.error = "Đã tuyển không được vượt quá số lượng cần tuyển.";
      }

      return {
        ...prev,
        [shiftId]: updated,
      };
    });
  };

  const handleUpdateShift = async (shiftId: string) => {
    const editState = editingShifts[shiftId];
    if (!editState || !detail) return;

    if (editState.assignedCount > editState.totalSlots) {
      setEditingShifts((prev) => ({
        ...prev,
        [shiftId]: { ...prev[shiftId], error: "Số lượng đã tuyển vượt quá số lượng cần tuyển." },
      }));
      return;
    }

    setEditingShifts((prev) => ({
      ...prev,
      [shiftId]: { ...prev[shiftId], saving: true, error: "" },
    }));

    try {
      await jobPostingApi.updateShiftDate(organizationId, detail.id, shiftId, {
        totalSlots: editState.totalSlots,
        assignedCount: editState.assignedCount,
      });

      setEditingShifts((prev) => ({
        ...prev,
        [shiftId]: { ...prev[shiftId], saving: false, success: true, error: "" },
      }));

      const data = await jobPostingApi.getDetail(organizationId, detail.id);
      setDetail(data as unknown as JobPostingDetail);

      setTimeout(() => {
        setEditingShifts((prev) => {
          if (!prev[shiftId]) return prev;
          return {
            ...prev,
            [shiftId]: { ...prev[shiftId], success: false },
          };
        });
      }, 2500);
    } catch (err: any) {
      setEditingShifts((prev) => ({
        ...prev,
        [shiftId]: {
          ...prev[shiftId],
          saving: false,
          error: err.message || "Cập nhật thất bại.",
        },
      }));
    }
  };

  const handleUndoAll = async () => {
    if (!initialShiftDates || !detail || !organizationId) return;
    if (!window.confirm("Bạn có chắc chắn muốn hoàn tác tất cả các thay đổi về trạng thái ban đầu?")) return;
    
    setIsUndoing(true);
    const currentShifts = detail.shiftDates || [];
    const changedShifts = currentShifts.filter(current => {
      const initial = initialShiftDates.find(s => s.id === current.id);
      if (!initial) return false;
      return current.totalSlots !== initial.totalSlots || current.assignedCount !== initial.assignedCount;
    });

    if (changedShifts.length === 0) {
      alert("Không có thay đổi nào cần hoàn tác.");
      setIsUndoing(false);
      return;
    }

    try {
      const promises = changedShifts.map(current => {
        const initial = initialShiftDates.find(s => s.id === current.id)!;
        return jobPostingApi.updateShiftDate(organizationId, detail.id, current.id, {
          totalSlots: initial.totalSlots,
          assignedCount: initial.assignedCount,
        });
      });

      await Promise.all(promises);
      await loadDetail(organizationId);
      alert("Hoàn tác thành công!");
    } catch (err: any) {
      alert(err.message || "Đã xảy ra lỗi khi hoàn tác.");
    } finally {
      setIsUndoing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const shiftDates = detail?.shiftDates || [];
  const totalSlotsNeeded = shiftDates.reduce((sum, sd) => sum + sd.totalSlots, 0);
  const totalAssigned = shiftDates.reduce((sum, sd) => sum + sd.assignedCount, 0);
  const fillRate = totalSlotsNeeded > 0 ? Math.round((totalAssigned / totalSlotsNeeded) * 100) : 0;

  const hasShiftDates = shiftDates.length > 0;

  // Memoized applicant list sorted by conversation createdAt ascending (applied earlier first)
  const filteredConversations = useMemo(() => {
    const sorted = [...conversations].sort((a, b) => {
      return (
        new Date(a.conversation.createdAt).getTime() -
        new Date(b.conversation.createdAt).getTime()
      );
    });

    if (positionFilter === "ALL") return sorted;

    const targetJob = detail?.jobs.find((j) => j.id === positionFilter);
    if (!targetJob) return sorted;

    const jobTitleLower = targetJob.title.toLowerCase();

    return sorted.filter((item) => {
      const conv = item.conversation;
      const otherUser = conv.participantIds.find((p) => p.id !== user?.id && p._id !== user?.id);
      const workerId = otherUser?.id || otherUser?._id;

      // Check 1: Slot association
      if (workerId && workerJobMap.get(workerId)?.includes(positionFilter)) {
        return true;
      }

      // Check 2: Content mentions
      const lastMsgMatch = conv.lastMessage?.toLowerCase().includes(jobTitleLower);
      return !!lastMsgMatch;
    });
  }, [conversations, positionFilter, detail, user, workerJobMap]);

  if (loading) {
    return (
      <div className="min-h-dvh ws-workspace text-slate-950 flex">
        <EmployerSidebar />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#00B14F]" />
        </main>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="min-h-dvh ws-workspace text-slate-950 flex">
        <EmployerSidebar />
        <main className="flex-1 p-6">
          <div className="mx-auto max-w-[800px] rounded-lg border border-red-200 bg-white p-6 text-center shadow-sm">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">Đã xảy ra lỗi</h2>
            <p className="mt-2 text-sm text-slate-600">{error || "Không tìm thấy dữ liệu bài đăng."}</p>
            <button
              onClick={() => navigate("/employer/job-postings")}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-action px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-action-hover"
            >
              Quay lại danh sách
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh ws-workspace text-slate-950">
      <div className="flex">
        <EmployerSidebar />

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 ws-workspace-header">
            <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
              <div className="flex items-center gap-4">
                <Link
                  to="/employer/job-postings"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  <ArrowLeft size={16} />
                </Link>
                <div>
                  <p className="text-xs font-semibold text-[#0A4B3E]">Quản lý bài đăng</p>
                  <h1 className="text-base font-bold text-slate-950">Trang chỉnh sửa & theo dõi ứng viên</h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndoAll}
                  disabled={isUndoing}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-white px-4 text-sm font-bold text-slate-700 border border-slate-300 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  {isUndoing ? <Loader2 size={16} className="animate-spin" /> : <Undo2 size={16} />}
                  Hoàn tác
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (document.activeElement instanceof HTMLElement) {
                      document.activeElement.blur();
                    }
                    alert("Lưu toàn bộ thay đổi thành công!");
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-action px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-action-hover"
                >
                  <Check size={16} />
                  Lưu toàn bộ
                </button>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      detail.status === "PUBLISHED"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : detail.status === "CLOSED"
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    {detail.status === "PUBLISHED" ? "Đang tuyển" : detail.status === "CLOSED" ? "Đóng tuyển" : "Nháp"}
                  </span>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">{detail.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Ngày tạo: {new Intl.DateTimeFormat("vi-VN", { dateStyle: "long" }).format(new Date(detail.createdAt))}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <p className="font-semibold">Tổng số người đang trao đổi</p>
                  <p className="mt-1 text-xl font-bold text-slate-950">{conversations.length}</p>
                </div>
              </div>

              {detail.description && (
                <div className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">
                  <p className="font-semibold text-slate-800">Mô tả bài đăng</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed">{detail.description}</p>
                </div>
              )}
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-emerald-50 p-2.5 text-[#00B14F]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">VỊ TRÍ ĐƯỢC ĐỊNH NGHĨA</p>
                    <p className="mt-0.5 text-2xl font-bold text-slate-950">{detail.jobs.length}</p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Số lượng vị trí tuyển dụng (VD: Phục vụ, Thu ngân)</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">TỔNG NHU CẦU TUYỂN</p>
                    <p className="mt-0.5 text-2xl font-bold text-slate-950">{totalSlotsNeeded}</p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Tổng chỉ tiêu tuyển dụng của tất cả các ca</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#EAF8F0] p-2.5 text-[#009643]">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">ĐÃ TUYỂN ĐƯỢC</p>
                    <p className="mt-0.5 text-2xl font-bold text-slate-950">{totalAssigned}</p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Số ca đã có ứng viên được chấp nhận</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#0A4B3E]/10 p-2.5 text-[#0A4B3E]">
                    <BadgePercent className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">TỶ LỆ LẤP ĐẦY</p>
                    <p className="mt-0.5 text-2xl font-bold text-slate-950">{fillRate}%</p>
                  </div>
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100">
                  <div className="h-1.5 rounded-full bg-action" style={{ width: `${fillRate}%` }} />
                </div>
              </div>
            </section>

            {!hasShiftDates && (
              <section className="rounded-lg border border-amber-200 bg-amber-50 p-5">
                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-200">
                    <AlertCircle className="h-5 w-5 text-amber-700" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-amber-900">Chưa có ca làm việc nào</p>
                    <p className="mt-1 text-sm text-amber-800">
                      Bạn đã thêm <strong>{detail.jobs.length}</strong> vị trí tuyển dụng, nhưng chưa tạo lịch làm việc (shift schedule). 
                    </p>
                    <p className="mt-2 text-sm text-amber-800">
                      Để tuyển dụng, bạn cần tạo <strong>shift template</strong> (mẫu ca) cho mỗi vị trí, rồi hệ thống sẽ tự sinh các ca cụ thể theo lịch.
                    </p>
                    <Link
                      to="/employer/job-postings"
                      className="mt-3 inline-flex h-9 items-center gap-2 rounded-md bg-amber-600 px-4 text-sm font-bold text-white transition-colors hover:bg-amber-700"
                    >
                      Quay lại danh sách bài đăng
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {/* Chi tiết ca làm việc — Calendar Grid */}
            <ShiftCalendarGrid
              detail={detail}
              shiftDates={shiftDates}
              editingShifts={editingShifts}
              onShiftChange={handleShiftChange}
              onUpdateShift={handleUpdateShift}
              formatCurrency={formatCurrency}
            />

            {/* Bottom section: Danh sách người đang ứng tuyển (Full width format) */}
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                <div className="flex items-center gap-2">
                  <MessageSquareText className="h-5 w-5 text-[#00B14F]" />
                  <h3 className="text-base font-bold text-slate-900">Danh sách người đang ứng tuyển</h3>
                </div>
                {detail && detail.jobs.length > 0 && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <span>Lọc theo vị trí:</span>
                    <select
                      value={positionFilter}
                      onChange={(e) => setPositionFilter(e.target.value)}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#00B14F]"
                    >
                      <option value="ALL">Tất cả vị trí</option>
                      {detail.jobs.map((job) => (
                        <option key={job.id} value={job.id}>
                          {job.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  {positionFilter === "ALL" 
                    ? "Chưa có ứng viên nào liên hệ trao đổi cho bài đăng này." 
                    : "Không tìm thấy ứng viên nào cho vị trí đã lọc."}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredConversations.map((item) => {
                    const conversation = item.conversation;
                    const otherUser = conversation.participantIds.find((p) => p.id !== user?.id && p._id !== user?.id);
                    const workerId = otherUser?.id || otherUser?._id;
                    const active = selectedConversationId === conversation._id;

                    // Get matched jobs for tags
                    const matchedJobs: string[] = [];
                    if (workerId) {
                      const jobIds = workerJobMap.get(workerId) || [];
                      jobIds.forEach((jId) => {
                        const job = detail.jobs.find((j) => j.id === jId);
                        if (job) matchedJobs.push(job.title);
                      });
                    }

                    return (
                      <button
                        key={conversation._id}
                        type="button"
                        onClick={() => handleSelectApplicant(conversation._id)}
                        className={`flex w-full items-start gap-4 px-5 py-4 text-left transition-colors ${
                          active ? "bg-emerald-50/70" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0A4B3E]/10 font-bold text-[#0A4B3E]">
                          {getDisplayName(otherUser).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold text-slate-900">
                                {getDisplayName(otherUser)}
                              </p>
                              {matchedJobs.map((title) => (
                                <span
                                  key={title}
                                  className="inline-block bg-[#0A4B3E]/10 text-[#0A4B3E] text-[10px] font-bold px-1.5 py-0.5 rounded border border-emerald-900/5"
                                >
                                  {title}
                                </span>
                              ))}
                            </div>
                            <span className="text-[11px] font-medium text-slate-500">
                              {conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleDateString("vi-VN") : "Mới"}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm text-slate-600">
                            {conversation.lastMessage || "Đang chờ ứng viên gửi tin nhắn đầu tiên."}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
