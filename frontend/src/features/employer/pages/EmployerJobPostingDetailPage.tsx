import { getThemeForIndex } from "@/lib/ui/position-theme";
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  UserCheck,
  AlertCircle,
  Check,
  Users,
  BadgePercent,
  UserPlus,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { EmployerSidebar } from "@/components/layout/EmployerSidebar";
import { jobPostingApi } from "@/lib/api/job-posting.api";
import { organizationApi } from "@/lib/api/organization.api";
import { employerApi } from "@/lib/api/employer.api";

// Color mapping matching HomeJobCard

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

export function EmployerJobPostingDetailPage() {
  const { postingId } = useParams<{ postingId: string }>();
  const navigate = useNavigate();
  const [organizationId, setOrganizationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<JobPostingDetail | null>(null);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const handleDeleteDraft = async () => {
    if (!organizationId || !detail || detail.status !== "DRAFT") return;
    if (!window.confirm("Bạn có chắc chắn muốn xóa bài nháp này không?"))
      return;

    setActionLoading(true);
    try {
      await jobPostingApi.delete(organizationId, detail.id);
      navigate("/employer/job-postings");
    } catch (err: any) {
      alert(err.message || "Không thể xóa bài nháp.");
      setActionLoading(false);
    }
  };

  // Local state for editing quantities per shift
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

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const orgs = await organizationApi.listMine();
        const profile = await employerApi.getProfile().catch(() => null);
        const defaultOrg = profile?.defaultOrganizationId ?? orgs[0]?.id ?? "";

        if (!defaultOrg) {
          throw new Error("Không tìm thấy tổ chức hoạt động.");
        }

        if (mounted) {
          setOrganizationId(defaultOrg);
          await loadDetail(defaultOrg);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || "Không thể tải thông tin bài đăng.");
          setLoading(false);
        }
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, [postingId]);

  const loadDetail = async (orgId: string) => {
    if (!postingId) return;
    try {
      const data = await jobPostingApi.getDetail(orgId, postingId);
      setDetail(data as unknown as JobPostingDetail);

      // Initialize edit form states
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
    } catch (err: any) {
      setError("Không thể tải chi tiết bài đăng hoặc ca làm việc.");
    } finally {
      setLoading(false);
    }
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

      // Validation: assignedCount cannot exceed totalSlots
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
        [shiftId]: {
          ...prev[shiftId],
          error: "Số lượng đã tuyển vượt quá số lượng cần tuyển.",
        },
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
        [shiftId]: {
          ...prev[shiftId],
          saving: false,
          success: true,
          error: "",
        },
      }));

      // Reload detail to get calculated fields from backend
      const data = await jobPostingApi.getDetail(organizationId, detail.id);
      setDetail(data as unknown as JobPostingDetail);

      // Reset success state after a delay
      setTimeout(() => {
        setEditingShifts((prev) => {
          if (!prev[shiftId]) return prev;
          return {
            ...prev,
            [shiftId]: { ...prev[shiftId], success: false },
          };
        });
      }, 3000);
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  // Compute statistics
  const shiftDates = detail?.shiftDates || [];
  const totalSlotsNeeded = shiftDates.reduce(
    (sum, sd) => sum + sd.totalSlots,
    0,
  );
  const totalAssigned = shiftDates.reduce(
    (sum, sd) => sum + sd.assignedCount,
    0,
  );
  const totalReserved = shiftDates.reduce(
    (sum, sd) => sum + sd.reservedCount,
    0,
  );
  const fillRate =
    totalSlotsNeeded > 0
      ? Math.round((totalAssigned / totalSlotsNeeded) * 100)
      : 0;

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
          <div className="max-w-[800px] mx-auto bg-white border border-red-200 rounded-lg p-6 text-center space-y-4">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Đã xảy ra lỗi</h2>
            <p className="text-sm text-slate-600">
              {error || "Không tìm thấy dữ liệu bài đăng."}
            </p>
            <button
              onClick={() => navigate("/employer/job-postings")}
              className="inline-flex h-10 items-center justify-center rounded-md bg-action px-4 text-sm font-bold text-white shadow-sm hover:bg-action-hover transition-colors"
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
          {/* Header */}
          <header className="sticky top-0 z-20 ws-workspace-header">
            <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-4 px-4 sm:px-6">
              <Link
                to="/employer/job-postings"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
              >
                <ArrowLeft size={16} />
              </Link>
              <div>
                <p className="text-xs font-semibold text-[#0A4B3E]">
                  Quản lý bài đăng
                </p>
                <h1 className="text-base font-bold text-slate-950">
                  Trạng thái tuyển dụng chi tiết
                </h1>
              </div>
            </div>
          </header>

          {/* Content */}
          <div className="mx-auto max-w-[1180px] space-y-6 px-4 py-6 sm:px-6">
            {/* General info card */}
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                      detail.status === "PUBLISHED"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : detail.status === "CLOSED"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {detail.status === "PUBLISHED"
                      ? "Đang tuyển"
                      : detail.status === "CLOSED"
                        ? "Đóng tuyển"
                        : "Nháp"}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-2">
                    {detail.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Ngày tạo:{" "}
                    {new Intl.DateTimeFormat("vi-VN", {
                      dateStyle: "long",
                    }).format(new Date(detail.createdAt))}
                  </p>
                </div>
              </div>
              {detail.description && (
                <div className="text-sm text-slate-600 pt-2 border-t border-slate-100">
                  <p className="font-semibold text-slate-800">
                    Mô tả bài đăng:
                  </p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed">
                    {detail.description}
                  </p>
                </div>
              )}
            </section>

            {/* Statistical summary dashboard widgets */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-emerald-50 p-2.5 text-[#00B14F]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">
                      TỔNG NHU CẦU TUYỂN
                    </p>
                    <p className="text-2xl font-bold text-slate-950 mt-0.5">
                      {totalSlotsNeeded}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Tổng chỉ tiêu tuyển dụng của tất cả các ca
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#EAF8F0] p-2.5 text-[#009643]">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">
                      ĐÃ TUYỂN ĐƯỢC
                    </p>
                    <p className="text-2xl font-bold text-slate-950 mt-0.5">
                      {totalAssigned}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Bao gồm cả ứng viên hệ thống và tuyển ngoài
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">
                      HỒ SƠ ĐANG CHỜ DUYỆT
                    </p>
                    <p className="text-2xl font-bold text-slate-950 mt-0.5">
                      {totalReserved}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Số lượng hồ sơ đang đăng ký trên app cần phản hồi
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#0A4B3E]/10 p-2.5 text-[#0A4B3E]">
                    <BadgePercent className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">
                      TỶ LỆ LẤP ĐẦY CA
                    </p>
                    <p className="text-2xl font-bold text-slate-950 mt-0.5">
                      {fillRate}%
                    </p>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3">
                  <div
                    className="bg-action h-1.5 rounded-full"
                    style={{ width: `${fillRate}%` }}
                  />
                </div>
              </div>
            </section>

            {/* Jobs and Shifts list */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                Danh sách vị trí & ca làm việc
              </h3>

              {detail.jobs.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-slate-500 text-sm">
                  Chưa có vị trí tuyển dụng nào được thêm vào bài đăng.
                </div>
              ) : (
                (() => {
                  // Build unique sorted date list across all shifts
                  const uniqueDates = Array.from(
                    new Set(detail.shiftDates.map((d) => d.date.split("T")[0])),
                  ).sort();

                  // Build position rows: group shifts by position then by time
                  const positionRows = detail.jobs
                    .map((job, jobIdx) => {
                      const jobShifts = detail.shiftDates.filter(
                        (sd) => sd.jobId === job.id,
                      );
                      const shiftGroups: {
                        [time: string]: typeof detail.shiftDates;
                      } = {};
                      jobShifts.forEach((sd) => {
                        const key = `${sd.startTime} - ${sd.endTime}`;
                        if (!shiftGroups[key]) shiftGroups[key] = [];
                        shiftGroups[key].push(sd);
                      });

                      return {
                        job,
                        jobIdx,
                        shifts: Object.entries(shiftGroups).map(
                          ([time, datesList]) => ({ time, datesList }),
                        ),
                      };
                    })
                    .filter((p) => p.shifts.length > 0);

                  return (
                    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left">
                          <thead>
                            <tr className="bg-slate-700 text-white">
                              <th className="px-4 py-3 text-center text-xs font-bold border-r border-slate-600 whitespace-nowrap min-w-[130px]">
                                Bộ phận
                              </th>
                              <th className="px-3 py-3 text-center text-xs font-bold border-r border-slate-600 whitespace-nowrap min-w-[110px]">
                                Ca làm việc
                              </th>
                              {uniqueDates.map((dateStr) => (
                                <th
                                  key={dateStr}
                                  className="px-2 py-3 text-center border-r border-slate-600 whitespace-nowrap min-w-[65px]"
                                >
                                  <p className="text-[10px] font-bold opacity-60">
                                    {dayName(dateStr)}
                                  </p>
                                  <p className="text-xs font-bold">
                                    {formatDateHeader(dateStr)}
                                  </p>
                                </th>
                              ))}
                              <th className="px-4 py-3 text-center text-xs font-bold border-r border-slate-600 whitespace-nowrap min-w-[90px]">
                                Mức lương
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-bold whitespace-nowrap min-w-[200px]">
                                Số lượng cần tuyển
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {positionRows.map(({ job, jobIdx, shifts }) => {
                              const theme = getThemeForIndex(jobIdx);
                              const firstShiftSalary =
                                shifts[0]?.datesList[0]?.salary ?? 0;
                              const salaryLabel =
                                formatCurrency(firstShiftSalary);

                              return shifts.map(
                                ({ time, datesList }, shiftIdx) => (
                                  <tr
                                    key={`${job.id}-${time}`}
                                    className={`${theme.bg} border-b border-slate-200`}
                                  >
                                    {/* Position cell: rowspan first shift only */}
                                    {shiftIdx === 0 && (
                                      <td
                                        rowSpan={shifts.length}
                                        className="px-4 py-3 text-sm font-bold text-slate-800 border-r border-slate-300 align-middle text-center"
                                      >
                                        <div>{job.title}</div>
                                        {job.position && (
                                          <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                                            {job.position.name}
                                          </div>
                                        )}
                                      </td>
                                    )}

                                    {/* Shift time */}
                                    <td className="px-3 py-3 text-xs font-semibold text-slate-700 border-r border-slate-300 text-center whitespace-nowrap">
                                      {time}
                                    </td>

                                    {/* Date cells */}
                                    {uniqueDates.map((dateStr) => {
                                      const matched = datesList.find(
                                        (d) => d.date.split("T")[0] === dateStr,
                                      );
                                      return (
                                        <td
                                          key={dateStr}
                                          className="px-2 py-3 text-sm border-r border-slate-300 text-center"
                                        >
                                          {matched && matched.totalSlots > 0 ? (
                                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-action/10 text-[#009643] text-xs font-extrabold">
                                              {matched.totalSlots}
                                            </span>
                                          ) : (
                                            ""
                                          )}
                                        </td>
                                      );
                                    })}

                                    {/* Salary cell: rowspan */}
                                    {shiftIdx === 0 && (
                                      <td
                                        rowSpan={shifts.length}
                                        className="px-4 py-3 text-xs font-extrabold text-slate-900 text-center align-middle border-r border-slate-300 whitespace-nowrap"
                                      >
                                        {salaryLabel}
                                      </td>
                                    )}

                                    {/* Edit slot cell per each shift-date combo */}
                                    <td className="px-4 py-3 border-slate-300">
                                      <div className="flex flex-col gap-1.5">
                                        {datesList.map((shift) => {
                                          const editState = editingShifts[
                                            shift.id
                                          ] || {
                                            totalSlots: shift.totalSlots,
                                            assignedCount: shift.assignedCount,
                                            saving: false,
                                            success: false,
                                            error: "",
                                          };
                                          const hasChanges =
                                            editState.totalSlots !==
                                            shift.totalSlots;

                                          return (
                                            <div
                                              key={shift.id}
                                              className="flex items-center gap-2"
                                            >
                                              {/* Date label */}
                                              <span className="text-[11px] font-semibold text-slate-500 w-16 shrink-0">
                                                {formatDateHeader(
                                                  shift.date.split("T")[0],
                                                )}
                                              </span>

                                              {/* Stepper */}
                                              <div className="flex items-center gap-0 border border-slate-300 rounded-md overflow-hidden bg-white">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleShiftChange(
                                                      shift.id,
                                                      "totalSlots",
                                                      Math.max(
                                                        1,
                                                        editState.totalSlots -
                                                          1,
                                                      ),
                                                    )
                                                  }
                                                  disabled={
                                                    editState.saving ||
                                                    editState.totalSlots <= 1
                                                  }
                                                  className="h-7 w-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors border-r border-slate-300"
                                                >
                                                  <Minus size={12} />
                                                </button>
                                                <span className="w-8 text-center text-sm font-bold text-slate-800 select-none">
                                                  {editState.totalSlots}
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleShiftChange(
                                                      shift.id,
                                                      "totalSlots",
                                                      editState.totalSlots + 1,
                                                    )
                                                  }
                                                  disabled={editState.saving}
                                                  className="h-7 w-7 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors border-l border-slate-300"
                                                >
                                                  <Plus size={12} />
                                                </button>
                                              </div>

                                              {/* Save button */}
                                              <button
                                                onClick={() =>
                                                  handleUpdateShift(shift.id)
                                                }
                                                disabled={
                                                  editState.saving ||
                                                  !hasChanges
                                                }
                                                className={`h-7 inline-flex items-center justify-center gap-1 rounded-md px-3 text-xs font-bold transition-colors ${
                                                  editState.success
                                                    ? "bg-emerald-50 border border-emerald-200 text-[#009643]"
                                                    : hasChanges
                                                      ? "bg-action text-white border border-transparent"
                                                      : "bg-slate-50 border border-slate-200 text-slate-400 cursor-not-allowed"
                                                }`}
                                              >
                                                {editState.saving ? (
                                                  <Loader2
                                                    size={11}
                                                    className="animate-spin"
                                                  />
                                                ) : editState.success ? (
                                                  <Check size={11} />
                                                ) : null}
                                                {editState.success
                                                  ? "Đã lưu"
                                                  : "Lưu"}
                                              </button>

                                              {editState.error && (
                                                <span className="text-[11px] text-red-500 font-medium">
                                                  {editState.error}
                                                </span>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </td>
                                  </tr>
                                ),
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>

            {detail?.status === "DRAFT" && (
              <div className="flex justify-end pt-4 border-t border-slate-200 mt-6">
                <button
                  disabled={actionLoading}
                  onClick={handleDeleteDraft}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-rose-50 px-4 text-sm font-bold text-rose-600 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  {actionLoading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  Xóa bài nháp
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
