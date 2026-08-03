import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Copy,
  Loader2,
  Plus,
  Send,
  Trash2,
  X,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { EmployerSidebar } from "@/components/layout/EmployerSidebar";
import {
  catalogApi,
  type CatalogItem,
  type PositionItem,
} from "@/lib/api/catalog.api";
import { employerApi } from "@/lib/api/employer.api";
import {
  organizationApi,
  type Organization,
  type OrganizationPosition,
} from "@/lib/api/organization.api";
import {
  jobPostingApi,
  type CreateJobPostingPayload,
  type GenderRequirement,
} from "@/lib/api/job-posting.api";

type DemandCell = {
  any: number;
  male: number;
  female: number;
};

type TemplateRow = {
  id: string;
  positionId: string;
  startTime: string;
  endTime: string;
  salary: number;
  color?: string | null;
  cells: Record<string, DemandCell>;
};

type PostingForm = {
  title: string;
  description: string;
  address: string;
  provinceId: string;
  districtId: string;
  wardId: string;
  requirements: string;
  benefits: string;
};

const emptyCell = (): DemandCell => ({ any: 0, male: 0, female: 0 });

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const toDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addDays = (dateKey: string, days: number) => {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};

const formatDateHeader = (dateKey: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
  }).format(new Date(`${dateKey}T00:00:00`));

const dayName = (dateStr: string) => {
  const datePart = dateStr.slice(0, 10);
  const names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  return names[new Date(`${datePart}T00:00:00`).getDay()];
};

const weekdayOf = (dateKey: string) =>
  new Date(`${dateKey}T00:00:00Z`).getUTCDay();

const cellTotal = (cell: DemandCell) => cell.any + cell.male + cell.female;

const demandParts = [
  { key: "any", label: "Chung", shortLabel: "T" },
  { key: "male", label: "Nam", shortLabel: "N" },
  { key: "female", label: "Nữ", shortLabel: "Nữ" },
] as const;

const activeStyles = {
  any: {
    bg: "bg-[#EAF8F0]",
    border: "border-[#BDEBD0]",
    text: "text-[#009643]",
  },
  male: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-600",
  },
  female: {
    bg: "bg-rose-50",
    border: "border-rose-200",
    text: "text-rose-600",
  },
} as const;

const rowColors = [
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

function createInitialRows(todayKey: string): TemplateRow[] {
  return [
    {
      id: makeId(),
      positionId: "",
      startTime: "08:00",
      endTime: "16:00",
      salary: 300000,
      cells: { [todayKey]: emptyCell() },
    },
  ];
}

function formatMoney(value: number) {
  if (!value) return "";
  return new Intl.NumberFormat("vi-VN").format(value);
}

function numberOrZero(value: string) {
  const next = Number(value);
  return Number.isFinite(next) && next >= 0 ? next : 0;
}

function makePostingPayload(form: PostingForm): CreateJobPostingPayload {
  return {
    title: form.title.trim(),
    ...(form.description.trim()
      ? { description: form.description.trim() }
      : {}),
    ...(form.address.trim() ||
    form.provinceId ||
    form.districtId ||
    form.wardId
      ? {
          location: {
            ...(form.address.trim() ? { address: form.address.trim() } : {}),
            ...(form.provinceId ? { provinceId: form.provinceId } : {}),
            ...(form.districtId ? { districtId: form.districtId } : {}),
            ...(form.wardId ? { wardId: form.wardId } : {}),
          },
        }
      : {}),
    ...(form.requirements.trim()
      ? { requirements: form.requirements.trim() }
      : {}),
    ...(form.benefits.trim() ? { benefits: form.benefits.trim() } : {}),
  };
}

export function JobPostingCreatePage() {
  const navigate = useNavigate();
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [dates, setDates] = useState<string[]>([todayKey]);
  const [rows, setRows] = useState<TemplateRow[]>(() =>
    createInitialRows(todayKey),
  );
  const [positions, setPositions] = useState<OrganizationPosition[]>([]);
  const [catalogPositions, setCatalogPositions] = useState<PositionItem[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [provinces, setProvinces] = useState<CatalogItem[]>([]);
  const [districts, setDistricts] = useState<CatalogItem[]>([]);
  const [wards, setWards] = useState<CatalogItem[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishNow, setPublishNow] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState<PostingForm>({
    title: "",
    description: "",
    address: "",
    provinceId: "",
    districtId: "",
    wardId: "",
    requirements: "",
    benefits: "",
  });

  // Modal State for Quick Add Position
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddName, setQuickAddName] = useState("");
  const [quickAddCatalogId, setQuickAddCatalogId] = useState("");
  const [quickAddError, setQuickAddError] = useState("");
  const [quickAddSaving, setQuickAddSaving] = useState(false);
  const [targetRowIdForQuickAdd, setTargetRowIdForQuickAdd] = useState<string | null>(null);

  // Import AI State & Ref
  const [isImportLoading, setIsImportLoading] = useState(false);
  const [importError, setImportError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const groupedRows = useMemo(() => {
    const groups = new Map<string, TemplateRow[]>();
    const order: string[] = [];

    rows.forEach((row) => {
      const posId = row.positionId ? row.positionId : `empty-${row.id}`;
      if (!groups.has(posId)) {
        groups.set(posId, []);
        order.push(posId);
      }
      groups.get(posId)!.push(row);
    });

    return order.map((posId) => ({
      positionId: posId.startsWith("empty-") ? "" : posId,
      rows: groups.get(posId)!,
    }));
  }, [rows]);

  const positionById = useMemo(
    () => new Map(positions.map((position) => [position.id, position])),
    [positions],
  );

  useEffect(() => {
    let mounted = true;

    Promise.all([
      catalogApi.getPositions(),
      organizationApi.listMine(),
      catalogApi.getProvinces(),
      employerApi.getProfile().catch(() => null),
    ])
      .then(([positionItems, orgItems, provinceItems, profile]) => {
        if (!mounted) return;
        setCatalogPositions(positionItems);
        setOrganizations(orgItems);
        setProvinces(provinceItems);
        const defaultOrg =
          profile?.defaultOrganizationId ?? orgItems[0]?.id ?? "";
        setOrganizationId(defaultOrg);
        const defaultOrganization = orgItems.find(
          (org) => org.id === defaultOrg,
        );
        if (defaultOrganization?.address) {
          setForm((current) => ({
            ...current,
            address: current.address || defaultOrganization.address,
            provinceId: defaultOrganization.provinceId,
            districtId: defaultOrganization.districtId,
            wardId: defaultOrganization.wardId,
          }));
        }
      })
      .catch(() => {
        if (mounted) setError("Không tải được danh mục.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Fetch custom positions when organizationId changes
  useEffect(() => {
    if (!organizationId) {
      setPositions([]);
      return;
    }
    let mounted = true;
    organizationApi.getPositions(organizationId)
      .then((items) => {
        if (mounted) setPositions(items);
      })
      .catch(() => {
        if (mounted) setError("Không tải được bộ phận của doanh nghiệp.");
      });

    return () => {
      mounted = false;
    };
  }, [organizationId]);

  useEffect(() => {
    if (!form.provinceId) {
      setDistricts([]);
      setWards([]);
      return;
    }

    catalogApi.getDistricts(form.provinceId).then(setDistricts);
  }, [form.provinceId]);

  useEffect(() => {
    if (!form.districtId) {
      setWards([]);
      return;
    }

    catalogApi.getWards(form.districtId).then(setWards);
  }, [form.districtId]);

  const updateForm = (field: keyof PostingForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleOrganizationChange = (nextOrganizationId: string) => {
    setOrganizationId(nextOrganizationId);
    const nextOrganization = organizations.find(
      (organization) => organization.id === nextOrganizationId,
    );
    if (!nextOrganization) return;
    setForm((current) => ({
      ...current,
      address: nextOrganization.address,
      provinceId: nextOrganization.provinceId,
      districtId: nextOrganization.districtId,
      wardId: nextOrganization.wardId,
    }));
  };

  const updateRow = <K extends keyof TemplateRow>(
    rowId: string,
    field: K,
    value: TemplateRow[K],
  ) => {
    setRows((current) =>
      current.map((row) =>
        row.id === rowId ? { ...row, [field]: value } : row,
      ),
    );
  };

  const handleTimeBlur = (rowId: string, field: "startTime" | "endTime", val: string) => {
    const fallback = field === "startTime" ? "08:00" : "16:00";
    if (!val.trim()) {
      updateRow(rowId, field, fallback);
      return;
    }

    const cleaned = val.replace(/[^0-9:]/g, "");
    
    let hrs = 8;
    let mins = 0;

    if (cleaned.includes(":")) {
      const parts = cleaned.split(":");
      hrs = parseInt(parts[0], 10) || 0;
      mins = parseInt(parts[1], 10) || 0;
    } else {
      const digits = cleaned;
      if (digits.length === 1 || digits.length === 2) {
        hrs = parseInt(digits, 10) || 0;
        mins = 0;
      } else if (digits.length === 3) {
        hrs = parseInt(digits.slice(0, 1), 10) || 0;
        mins = parseInt(digits.slice(1), 10) || 0;
      } else if (digits.length === 4) {
        hrs = parseInt(digits.slice(0, 2), 10) || 0;
        mins = parseInt(digits.slice(2), 10) || 0;
      } else {
        updateRow(rowId, field, fallback);
        return;
      }
    }

    if (hrs < 0 || hrs > 23 || mins < 0 || mins > 59) {
      updateRow(rowId, field, fallback);
      return;
    }

    const formatted = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
    updateRow(rowId, field, formatted);
  };

  const openQuickAddModal = (rowId: string) => {
    setTargetRowIdForQuickAdd(rowId);
    setQuickAddName("");
    setQuickAddCatalogId(catalogPositions[0]?.id || "");
    setQuickAddError("");
    setIsQuickAddOpen(true);
  };

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddName.trim()) {
      setQuickAddError("Vui lòng nhập tên bộ phận.");
      return;
    }
    if (!quickAddCatalogId) {
      setQuickAddError("Vui lòng chọn danh mục gốc.");
      return;
    }
    if (!organizationId) {
      setQuickAddError("Cần chọn tổ chức trước.");
      return;
    }

    setQuickAddSaving(true);
    setQuickAddError("");

    try {
      const created = await organizationApi.createPosition(organizationId, {
        name: quickAddName.trim(),
        catalogPositionId: quickAddCatalogId,
      });

      setPositions((prev) => [...prev, created]);

      if (targetRowIdForQuickAdd) {
        const oldRow = rows.find((r) => r.id === targetRowIdForQuickAdd);
        const oldPosId = oldRow?.positionId;
        if (oldPosId) {
          setRows((current) =>
            current.map((r) =>
              r.positionId === oldPosId ? { ...r, positionId: created.id } : r
            )
          );
        } else {
          updateRow(targetRowIdForQuickAdd, "positionId", created.id);
        }
      }

      setIsQuickAddOpen(false);
    } catch (err: any) {
      setQuickAddError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setQuickAddSaving(false);
    }
  };

  const handleImportClick = () => {
    if (!organizationId) {
      setError("Vui lòng chọn tổ chức trước khi thực hiện import.");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = "";
    setIsImportLoading(true);
    setImportError("");
    setError("");
    setSuccess("");

    try {
      const response = await jobPostingApi.importSchedule(organizationId, file);
      
      if (response.dates && response.dates.length > 0) {
        setDates(response.dates);
      }
      
      if (response.rows && response.rows.length > 0) {
        const importedColors = response.rows.map((r: any) => r.color).filter(Boolean);
        const colorCounts = new Map<string, number>();
        for (const c of importedColors) {
          colorCounts.set(c, (colorCounts.get(c) || 0) + 1);
        }
        
        let useSystem = importedColors.length === 0;
        for (const [, count] of colorCounts.entries()) {
          if (count > 5) {
            useSystem = true;
            break;
          }
        }
        
        const finalRows = response.rows.map((row: any) => ({
          ...row,
          color: useSystem ? null : row.color,
        }));
        
        setRows(finalRows);
      }

      const updatedPositions = await organizationApi.getPositions(organizationId);
      setPositions(updatedPositions);

      setSuccess("Đã tự động đọc và thiết lập bảng lịch biểu ca làm từ file của bạn thành công.");
    } catch (err: any) {
      setImportError(err instanceof Error ? err.message : "Có lỗi xảy ra khi xử lý file.");
    } finally {
      setIsImportLoading(false);
    }
  };

  const updateCell = (
    rowId: string,
    dateKey: string,
    field: keyof DemandCell,
    value: number,
  ) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== rowId) return row;
        const currentCell = row.cells[dateKey] ?? emptyCell();
        return {
          ...row,
          cells: {
            ...row.cells,
            [dateKey]: { ...currentCell, [field]: value },
          },
        };
      }),
    );
  };

  const addDate = () => {
    const nextDate = addDays(dates.at(-1) ?? todayKey, 1);
    setDates((current) => [...current, nextDate]);
    setRows((current) =>
      current.map((row) => ({
        ...row,
        cells: { ...row.cells, [nextDate]: emptyCell() },
      })),
    );
  };

  const removeDate = (dateKey: string) => {
    if (dates.length === 1) return;
    setDates((current) => current.filter((date) => date !== dateKey));
    setRows((current) =>
      current.map((row) => {
        const nextCells = { ...row.cells };
        delete nextCells[dateKey];
        return { ...row, cells: nextCells };
      }),
    );
  };

  const addRow = () => {
    const usedPosIds = new Set(rows.map((r) => r.positionId));
    const nextPos = positions.find((p) => !usedPosIds.has(p.id)) || positions[0];

    const nextRow: TemplateRow = {
      id: makeId(),
      positionId: nextPos?.id ?? "",
      startTime: "08:00",
      endTime: "16:00",
      salary: rows.at(-1)?.salary ?? 250000,
      cells: Object.fromEntries(dates.map((date) => [date, emptyCell()])),
    };
    setRows((current) => [...current, nextRow]);
  };

  const addShiftToDepartment = (posId: string) => {
    const lastRowOfDep = [...rows].reverse().find((r) => r.positionId === posId);
    const nextRow: TemplateRow = {
      id: makeId(),
      positionId: posId,
      startTime: "08:00",
      endTime: "16:00",
      salary: lastRowOfDep?.salary ?? 250000,
      color: lastRowOfDep?.color || null,
      cells: Object.fromEntries(dates.map((date) => [date, emptyCell()])),
    };
    setRows((current) => [...current, nextRow]);
  };

  const duplicateRow = (row: TemplateRow) => {
    setRows((current) => [
      ...current,
      {
        ...row,
        id: makeId(),
        cells: Object.fromEntries(
          dates.map((date) => [date, { ...(row.cells[date] ?? emptyCell()) }]),
        ),
      },
    ]);
  };

  const removeRow = (rowId: string) => {
    if (rows.length === 1) return;
    setRows((current) => current.filter((row) => row.id !== rowId));
  };

  const fillWeek = () => {
    const start = dates[0] ?? todayKey;
    const nextDates = Array.from({ length: 7 }, (_, index) =>
      addDays(start, index),
    );
    setDates(nextDates);
    setRows((current) =>
      current.map((row) => ({
        ...row,
        cells: Object.fromEntries(
          nextDates.map((date) => [date, row.cells[date] ?? emptyCell()]),
        ),
      })),
    );
  };

  const validate = () => {
    if (!organizationId) return "Cần chọn tổ chức để đăng tuyển.";
    if (form.title.trim().length < 3) return "Tiêu đề cần ít nhất 3 ký tự.";
    const validRows = rows.filter((row) => row.positionId);
    if (!validRows.length) return "Cần thêm ít nhất một bộ phận.";
    if (
      !validRows.some((row) =>
        dates.some((date) => cellTotal(row.cells[date] ?? emptyCell()) > 0),
      )
    ) {
      return "Cần nhập ít nhất một ô số lượng.";
    }
    const invalidRows = validRows.filter(
      (row) => !row.startTime || !row.endTime || row.startTime === row.endTime,
    );
    if (invalidRows.length > 0) {
      const details = invalidRows
        .map((row) => {
          const depName =
            positions.find((p) => p.id === row.positionId)?.name ||
            "Chưa chọn bộ phận";
          const timeStr =
            row.startTime && row.endTime
              ? `${row.startTime} - ${row.endTime}`
              : "Chưa nhập đủ giờ";
          return `"${depName}" (${timeStr})`;
        })
        .join(", ");
      return `Khung giờ chưa hợp lệ tại các dòng: ${details}. Giờ bắt đầu và giờ kết thúc không được trùng nhau.`;
    }
    if (validRows.some((row) => row.salary < 0))
      return "Mức lương không hợp lệ.";
    
    // Validate dates không được trong quá khứ
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const pastDates = dates.filter((dateStr) => {
      const date = new Date(`${dateStr}T00:00:00`);
      return date < today;
    });
    if (pastDates.length > 0) {
      const pastDatesList = pastDates.map(d => new Intl.DateTimeFormat("vi-VN", {dateStyle: "short"}).format(new Date(`${d}T00:00:00`))).join(", ");
      return `Ngày không được trong quá khứ: ${pastDatesList}`;
    }
    
    return "";
  };

  const submit = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const posting = await jobPostingApi.create(
        organizationId,
        makePostingPayload(form),
      );

      const selectedPositionIds = Array.from(
        new Set(rows.map((row) => row.positionId).filter(Boolean)),
      );
      const createdJobs = await jobPostingApi.addJobs(
        organizationId,
        posting.id,
        {
          jobs: selectedPositionIds.map((customPosId, index) => {
            const position = positionById.get(customPosId);
            return {
              positionId: position?.catalogPositionId ?? customPosId,
              organizationPositionId: customPosId,
              title: position?.name ?? "Bộ phận",
              sortOrder: index,
            };
          }),
        },
      );
      const jobByPosition = new Map(
        createdJobs.map((job) => [job.organizationPositionId || job.positionId, job]),
      );

      for (const row of rows) {
        const job = jobByPosition.get(row.positionId);
        if (!job) continue;

        for (const date of dates) {
          const cell = row.cells[date] ?? emptyCell();
          const entries: Array<[GenderRequirement, number, string]> = [
            ["ANY", cell.any, "Chung"],
            ["MALE", cell.male, "Nam"],
            ["FEMALE", cell.female, "Nữ"],
          ];

          for (const [genderRequirement, quantity, label] of entries) {
            if (quantity <= 0) continue;
            const template = await jobPostingApi.createShiftTemplate(
              organizationId,
              posting.id,
              job.id,
              {
                name: `${job.title} ${row.startTime}-${row.endTime} ${formatDateHeader(date)} ${label}`,
                weekdays: [weekdayOf(date)],
                startTime: row.startTime,
                endTime: row.endTime,
                salary: row.salary,
                slotsPerShift: quantity,
                genderRequirement,
                effectiveFrom: date,
                effectiveTo: date,
              },
            );
            await jobPostingApi.generateShiftDates(
              organizationId,
              posting.id,
              job.id,
              template.id,
              true,
            );
          }
        }
      }

      if (publishNow) {
        await jobPostingApi.publish(organizationId, posting.id);
      }

      setSuccess(
        publishNow
          ? "Đã tạo và xuất bản bài đăng."
          : "Đã lưu bài đăng ở trạng thái nháp.",
      );
      navigate("/employer/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không tạo được bài đăng.");
    } finally {
      setSaving(false);
    }
  };

  const totalDemand = rows.reduce(
    (sum, row) =>
      sum +
      dates.reduce(
        (dateSum, date) => dateSum + cellTotal(row.cells[date] ?? emptyCell()),
        0,
      ),
    0,
  );

  return (
    <div className="min-h-dvh bg-white text-slate-900">
      <div className="flex">
        <EmployerSidebar />

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-[1380px] items-center gap-4 px-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0A4B3E]">
                  Bài đăng tuyển dụng casual
                </p>
                <h1 className="truncate text-base font-bold text-slate-900">
                  Lịch nhu cầu theo bộ phận, ngày và khung giờ
                </h1>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <Link
                  to="/employer/dashboard"
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  <ArrowLeft size={16} />
                  <span className="hidden sm:inline">Quay lại</span>
                </Link>
                <button
                  type="button"
                  onClick={submit}
                  disabled={saving || loading}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#00B14F] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#009643] disabled:pointer-events-none disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {publishNow ? "Đăng tuyển" : "Lưu nháp"}
                </button>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1380px] space-y-5 px-4 py-5 sm:px-6">
            <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="space-y-1.5 md:col-span-2">
                    <span className="text-xs font-bold uppercase text-slate-500">
                      Tiêu đề bài đăng
                    </span>
                    <input
                      value={form.title}
                      onChange={(event) =>
                        updateForm("title", event.target.value)
                      }
                      placeholder="VD: Sheraton Grand Danang tuyển nhân sự casual buồng phòng tháng 06/2026"
                      className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                    />
                  </label>

                  <label className="space-y-1.5 md:col-span-2">
                    <span className="text-xs font-bold uppercase text-slate-500">
                      Tổ chức
                    </span>
                    <select
                      value={organizationId}
                      onChange={(event) =>
                        handleOrganizationChange(event.target.value)
                      }
                      className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                    >
                      <option value="">Chọn tổ chức</option>
                      {organizations.map((organization) => (
                        <option key={organization.id} value={organization.id}>
                          {organization.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="space-y-4 md:col-span-2">
                    <h2 className="text-base font-bold text-slate-950">
                      Địa điểm doanh nghiệp
                    </h2>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold uppercase text-slate-500">
                        Địa chỉ chi tiết
                      </span>
                      <input
                        value={form.address}
                        onChange={(event) =>
                          updateForm("address", event.target.value)
                        }
                        placeholder="VD: 35 Trường Sa"
                        className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                      />
                    </label>

                    <div className="grid gap-4 md:grid-cols-3">
                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold uppercase text-slate-500">
                          Tỉnh/Thành phố
                        </span>
                        <select
                          value={form.provinceId}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              provinceId: event.target.value,
                              districtId: "",
                              wardId: "",
                            }))
                          }
                          className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                        >
                          <option value="">Chọn tỉnh/thành</option>
                          {provinces.map((province) => (
                            <option key={province.id} value={province.id}>
                              {province.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold uppercase text-slate-500">
                          Quận/Huyện
                        </span>
                        <select
                          value={form.districtId}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              districtId: event.target.value,
                              wardId: "",
                            }))
                          }
                          className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                        >
                          <option value="">Chọn quận/huyện</option>
                          {districts.map((district) => (
                            <option key={district.id} value={district.id}>
                              {district.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold uppercase text-slate-500">
                          Phường/Xã
                        </span>
                        <select
                          value={form.wardId}
                          onChange={(event) =>
                            updateForm("wardId", event.target.value)
                          }
                          className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                        >
                          <option value="">Chọn phường/xã</option>
                          {wards.map((ward) => (
                            <option key={ward.id} value={ward.id}>
                              {ward.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-md bg-slate-100 p-3">
                    <p className="text-xs font-bold text-slate-500">Ngày</p>
                    <p className="mt-1 text-2xl font-bold">{dates.length}</p>
                  </div>
                  <div className="rounded-md bg-slate-100 p-3">
                    <p className="text-xs font-bold text-slate-500">Dòng ca</p>
                    <p className="mt-1 text-2xl font-bold">{rows.length}</p>
                  </div>
                  <div className="rounded-md bg-zinc-100 p-3">
                    <p className="text-xs font-bold text-zinc-600">Nhu cầu</p>
                    <p className="mt-1 text-2xl font-bold">{totalDemand}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={addDate}
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <CalendarPlus size={15} />
                    Thêm ngày
                  </button>
                  <button
                    type="button"
                    onClick={fillWeek}
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Check size={15} />
                    Lập 7 ngày
                  </button>
                  <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex h-9 items-center gap-2 rounded-md bg-[#00B14F] px-3 text-xs font-bold text-white hover:bg-[#009643]"
                  >
                    <Plus size={15} />
                    Thêm bộ phận
                  </button>
                </div>

                <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={publishNow}
                    onChange={(event) => setPublishNow(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#0A4B3E]"
                  />
                  Xuất bản ngay sau khi tạo chỗ làm
                </label>
              </div>
            </section>

            {importError ? (
              <div className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Lỗi Import: {importError}</span>
              </div>
            ) : null}

             <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-bold">Mẫu ca làm</h2>
                  <button
                    type="button"
                    onClick={handleImportClick}
                    disabled={isImportLoading}
                    className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#EAF8F0] px-2.5 text-xs font-bold text-[#00B14F] border border-[#BDEBD0] shadow-sm hover:bg-[#BDEBD0] transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    {isImportLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    {isImportLoading ? "Đang xử lý..." : "Import bằng AI (Excel / Ảnh)"}
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                    className="hidden"
                  />
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded bg-slate-50 ring-1 ring-slate-200" />
                    Bộ phận
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#009643]" />
                    T = chung
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                    N = nam
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    Nữ = nữ
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-[1080px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-700 text-white">
                      <th className="w-[180px] min-w-[180px] border border-slate-500 px-3 py-2 text-left bg-slate-700">
                        Bộ phận
                      </th>
                      <th className="w-[110px] min-w-[110px] border border-slate-500 px-3 py-2 text-left bg-slate-700">
                        Ca
                      </th>
                      {dates.map((date) => (
                        <th
                          key={date}
                          className="w-[100px] min-w-[100px] border border-slate-500 px-2 py-2 bg-slate-700"
                        >
                          <div className="flex flex-col items-center justify-center gap-0.5">
                            <p className="text-[10px] font-bold opacity-60">{dayName(date)}</p>
                            <div className="flex items-center gap-1">
                              <span>{formatDateHeader(date)}</span>
                              <button
                                type="button"
                                onClick={() => removeDate(date)}
                                disabled={dates.length === 1}
                                className="rounded p-1 text-white/70 hover:bg-white/15 hover:text-white disabled:pointer-events-none disabled:opacity-30"
                                title="Xóa ngày"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </th>
                      ))}
                      <th className="w-[110px] min-w-[110px] border border-slate-500 px-3 py-2 bg-slate-700">
                        Mức lương
                      </th>
                      <th className="w-[70px] min-w-[70px] border border-slate-500 px-2 py-2 bg-slate-700">
                        Sửa
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedRows.map(({ positionId, rows: subRows }, groupIndex) => {
                      const rowBgColor = rowColors[groupIndex % rowColors.length];
                      return subRows.map((row, shiftIndex) => (
                        <tr
                          key={row.id}
                          style={{ "--row-bg": rowBgColor } as React.CSSProperties}
                          className="group text-slate-900"
                        >
                          {shiftIndex === 0 && (
                            <td
                              rowSpan={subRows.length}
                              className="border border-slate-300 p-2 align-middle w-[180px] min-w-[180px] text-center bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                            >
                              <div className="flex flex-col gap-2">
                                <select
                                  value={positionId}
                                  onChange={(event) => {
                                    const val = event.target.value;
                                    if (val === "QUICK_ADD_NEW") {
                                      openQuickAddModal(row.id);
                                    } else {
                                      setRows((current) =>
                                        current.map((r) =>
                                          subRows.some((sr) => sr.id === r.id)
                                            ? { ...r, positionId: val }
                                            : r
                                        )
                                      );
                                    }
                                  }}
                                  className="h-10 w-full rounded-md border-0 bg-transparent px-1 text-sm font-extrabold text-slate-800 outline-none cursor-pointer hover:bg-slate-100/50 transition-colors text-center"
                                >
                                  <option value="">Chọn bộ phận</option>
                                  {positions.map((position) => (
                                    <option key={position.id} value={position.id}>
                                      {position.name}
                                    </option>
                                  ))}
                                  <option value="QUICK_ADD_NEW" className="text-[#00B14F] font-bold">
                                    + Thêm bộ phận mới...
                                  </option>
                                </select>
                                {positionId && (
                                  <button
                                    type="button"
                                    onClick={() => addShiftToDepartment(positionId)}
                                    className="inline-flex h-7 items-center justify-center gap-1 rounded bg-[#EAF8F0] px-2 text-xs font-bold text-[#00B14F] border border-[#BDEBD0] hover:bg-[#BDEBD0] transition-colors cursor-pointer w-fit mx-auto shadow-sm"
                                  >
                                    <Plus size={12} />
                                    Thêm ca làm
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                          <td
                            className="border border-slate-300 p-1 w-[110px] min-w-[110px] bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                          >
                            <div className="flex items-center justify-center gap-1 font-semibold text-slate-700">
                              <input
                                type="text"
                                maxLength={5}
                                placeholder="08:00"
                                value={row.startTime}
                                onChange={(event) =>
                                  updateRow(
                                    row.id,
                                    "startTime",
                                    event.target.value,
                                  )
                                }
                                onBlur={(event) =>
                                  handleTimeBlur(
                                    row.id,
                                    "startTime",
                                    event.target.value,
                                  )
                                }
                                className={`h-8 w-[45px] bg-transparent text-center text-xs font-bold outline-none border-b border-transparent hover:border-slate-300 focus:border-[#009643] cursor-pointer ${
                                  !row.startTime || !row.endTime || row.startTime === row.endTime
                                    ? "text-red-600 border-red-300"
                                    : ""
                                }`}
                                title={
                                  !row.startTime || !row.endTime || row.startTime === row.endTime
                                    ? "Khung giờ không hợp lệ: Giờ bắt đầu và kết thúc không được trùng nhau"
                                    : ""
                                }
                              />
                              <span className="text-slate-400">-</span>
                              <input
                                type="text"
                                maxLength={5}
                                placeholder="16:00"
                                value={row.endTime}
                                onChange={(event) =>
                                  updateRow(
                                    row.id,
                                    "endTime",
                                    event.target.value,
                                  )
                                }
                                onBlur={(event) =>
                                  handleTimeBlur(
                                    row.id,
                                    "endTime",
                                    event.target.value,
                                  )
                                }
                                className={`h-8 w-[45px] bg-transparent text-center text-xs font-bold outline-none border-b border-transparent hover:border-slate-300 focus:border-[#009643] cursor-pointer ${
                                  !row.startTime || !row.endTime || row.startTime === row.endTime
                                    ? "text-red-600 border-red-300"
                                    : ""
                                }`}
                                title={
                                  !row.startTime || !row.endTime || row.startTime === row.endTime
                                    ? "Khung giờ không hợp lệ: Giờ bắt đầu và kết thúc không được trùng nhau"
                                    : ""
                                }
                              />
                            </div>
                          </td>
                          {dates.map((date) => {
                            const cell = row.cells[date] ?? emptyCell();
                            return (
                              <td
                                key={date}
                                className="w-[100px] min-w-[100px] border border-slate-300 p-1 align-middle text-center bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                              >
                                <div className="group/cell w-full min-h-[28px] flex flex-col justify-center items-center">
                                  {/* Pills Layout (Reading State) */}
                                  <div className="flex flex-col items-center justify-center gap-1 w-full group-hover/cell:hidden group-focus-within/cell:hidden">
                                    {demandParts.map((part) => {
                                      const val = cell[part.key] || 0;
                                      if (val === 0) return null;
                                      const styles = activeStyles[part.key];
                                      const isChung = part.key === "any";
                                      return (
                                        <div
                                          key={part.key}
                                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 flex items-center justify-center gap-0.5 ${styles.bg} ${styles.border} ${styles.text}`}
                                        >
                                          <span>{val}</span>
                                          {!isChung && <span className="opacity-90">{part.label.toLowerCase()}</span>}
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {/* Edit Layout (Writing State) */}
                                  <div className="hidden group-hover/cell:flex group-focus-within/cell:flex items-center justify-center gap-1 w-full">
                                    {demandParts.map((part) => {
                                      const val = cell[part.key] || 0;
                                      const hasVal = val > 0;
                                      const styles = activeStyles[part.key];

                                      return (
                                        <label
                                          key={part.key}
                                          className={`w-7 h-7 shrink-0 rounded-md border transition-all flex items-center justify-center cursor-pointer ${
                                            hasVal
                                              ? `${styles.bg} ${styles.border} ${styles.text}`
                                              : "bg-white/30 border-transparent hover:bg-white hover:border-slate-300 text-slate-400 focus-within:border-[#00B14F]/40 focus-within:bg-white focus-within:shadow-sm"
                                          }`}
                                          title={part.label}
                                        >
                                          <input
                                            type="number"
                                            min={0}
                                            value={val || ""}
                                            placeholder={part.shortLabel}
                                            onChange={(event) =>
                                              updateCell(
                                                row.id,
                                                date,
                                                part.key,
                                                numberOrZero(event.target.value),
                                              )
                                            }
                                            className={`p-0 w-full h-full bg-transparent text-center text-xs font-extrabold outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none select-all ${
                                              hasVal
                                                ? styles.text
                                                : "text-slate-400 placeholder:text-slate-400 placeholder:opacity-100 placeholder:font-extrabold focus:text-slate-800"
                                            }`}
                                          />
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>
                              </td>
                            );
                          })}
                          <td
                            className="border border-slate-300 p-1 w-[110px] min-w-[110px] bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                          >
                            <div className="flex items-center justify-center gap-1 font-semibold text-slate-700">
                              <input
                                type="number"
                                min={0}
                                step={1000}
                                value={row.salary || ""}
                                onChange={(event) =>
                                  updateRow(
                                    row.id,
                                    "salary",
                                    numberOrZero(event.target.value),
                                  )
                                }
                                className="h-8 w-[68px] bg-transparent text-center text-xs font-bold outline-none border-b border-transparent hover:border-slate-300 focus:border-[#009643]"
                              />
                              <span className="text-xs font-extrabold text-slate-400">/ca</span>
                            </div>
                          </td>
                          <td
                            className="border border-slate-300 p-2 w-[70px] min-w-[70px] bg-[var(--row-bg)] group-hover:bg-slate-100/40 transition-colors"
                          >
                            <div className="flex justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => duplicateRow(row)}
                                className="flex h-7 w-7 items-center justify-center rounded-md bg-white/70 text-slate-600 ring-1 ring-slate-200 hover:bg-white hover:text-slate-800 transition-colors"
                                title="Nhân bản ca làm"
                              >
                                <Copy size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRow(row.id)}
                                disabled={rows.length === 1}
                                className="flex h-7 w-7 items-center justify-center rounded-md bg-white/70 text-red-600 ring-1 ring-slate-200 hover:bg-red-50 hover:text-red-700 transition-colors disabled:pointer-events-none disabled:opacity-40"
                                title="Xóa ca làm"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-3">
              <label className="space-y-1.5 lg:col-span-1">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Mô tả
                </span>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                  rows={5}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="space-y-1.5 lg:col-span-1">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Yêu cầu
                </span>
                <textarea
                  value={form.requirements}
                  onChange={(event) =>
                    updateForm("requirements", event.target.value)
                  }
                  rows={5}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="space-y-1.5 lg:col-span-1">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Quyền lợi
                </span>
                <textarea
                  value={form.benefits}
                  onChange={(event) =>
                    updateForm("benefits", event.target.value)
                  }
                  rows={5}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#009643] focus:ring-2 focus:ring-emerald-100"
                />
              </label>
            </section>

            {error ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </div>
            ) : null}
            {success ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                {success}
              </div>
            ) : null}
          </div>
        </main>
      </div>

      {/* Quick Add Position Modal */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-950">
                Thêm bộ phận tùy chỉnh mới
              </h3>
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleQuickAddSubmit} className="space-y-4">
              {quickAddError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{quickAddError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  Tên bộ phận <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Bếp La Plage, Bếp bánh, Nhà hàng Table 88..."
                  value={quickAddName}
                  onChange={(e) => setQuickAddName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-[#009643]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  Thuộc danh mục gốc <span className="text-red-500">*</span>
                </label>
                <select
                  value={quickAddCatalogId}
                  onChange={(e) => setQuickAddCatalogId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-[#009643]"
                >
                  {catalogPositions.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-400 leading-relaxed font-medium">
                  Chọn đúng danh mục gốc để AI dễ dàng tìm kiếm và đề xuất ca làm đến người lao động phù hợp.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 mt-5">
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  disabled={quickAddSaving}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:pointer-events-none transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={quickAddSaving}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#00B14F] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#009643] disabled:pointer-events-none disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
                >
                  {quickAddSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                  Thêm mới
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
