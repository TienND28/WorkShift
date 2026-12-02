import { Search, SlidersHorizontal, X } from "lucide-react";

export type JobFilters = {
  search: string;
  position: string;
  urgent: boolean;
  province?: string;
};

const positions = [
  "",
  "Phục vụ",
  "Giao hàng",
  "Bán hàng",
  "Kho vận",
  "Văn phòng",
];

export function HomeFilters({
  value,
  onChange,
}: {
  value: JobFilters;
  onChange: (value: JobFilters) => void;
}) {
  const hasFilter = Boolean(
    value.search || value.position || value.urgent || value.province,
  );
  return (
    <section
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
      aria-label="Tìm và lọc việc casual"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Tìm công việc</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={value.search}
            onChange={(event) =>
              onChange({ ...value, search: event.target.value })
            }
            placeholder="Tìm vị trí, doanh nghiệp hoặc địa điểm"
            className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-[#B5993B] focus:ring-2 focus:ring-[#B5993B]/15"
          />
        </label>
        <button
          type="button"
          onClick={() => onChange({ ...value, urgent: !value.urgent })}
          className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
            value.urgent
              ? "border-[#B5993B] bg-[#FFF8DF] text-[#54471F]"
              : "border-slate-300 bg-white text-slate-700 hover:border-[#B5993B]"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Cần người sớm
        </button>
        {hasFilter && (
          <button
            type="button"
            onClick={() =>
              onChange({ search: "", position: "", urgent: false })
            }
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" /> Xóa lọc
          </button>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {positions.map((position) => (
          <button
            key={position || "all"}
            type="button"
            onClick={() => onChange({ ...value, position })}
            className={`h-9 shrink-0 rounded-xl border px-4 text-sm font-semibold transition ${
              value.position === position
                ? "border-[#F7E3A2] bg-[#F7E3A2] text-[#54471F]"
                : "border-slate-300 bg-white text-slate-700 hover:border-[#B5993B]"
            }`}
          >
            {position || "Tất cả vị trí"}
          </button>
        ))}
      </div>
    </section>
  );
}
