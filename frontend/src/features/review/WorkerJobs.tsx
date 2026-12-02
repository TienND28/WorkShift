import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  Search,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { loginPath } from "@/features/auth/lib/navigation";
import { useReview } from "./review-context";
import { formatDay, formatPay, overlapping, type Shift } from "./review-data";

const normalize = (text: string) =>
  text
    .toLocaleLowerCase("vi-VN")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d");

export function WorkerJobs() {
  const { jobs } = useReview();
  const [params, setParams] = useSearchParams();
  const publicJobs = jobs.filter((job) => !job.internal);
  const keyword = params.get("q") ?? "";
  const area = params.get("area") ?? "";
  const day = params.get("day") ?? "";
  const areas = [...new Set(publicJobs.map((job) => job.area))];
  const days = [
    ...new Set(
      publicJobs.flatMap((job) => job.shifts.map((shift) => shift.day)),
    ),
  ].sort();
  const visible = publicJobs.filter(
    (job) =>
      normalize(job.title + " " + job.company).includes(normalize(keyword)) &&
      (!area || job.area === area) &&
      (!day ||
        job.shifts.some((shift) => shift.day === day && shift.openings > 0)),
  );

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const field of ["q", "area", "day"]) {
      const value = String(form.get(field) ?? "").trim();
      if (value) next.set(field, value);
    }
    setParams(next);
  }

  return (
    <main>
      <section className="review-hero">
        <div className="review-wrap">
          <h1 className="review-title">Việc làm theo ca</h1>
          <p className="review-muted mt-3">
            Tìm việc gần bạn, chọn ca phù hợp với lịch của mình.
          </p>
          <form
            key={params.toString()}
            onSubmit={search}
            className="mt-6 grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]"
          >
            <input
              className="review-field"
              name="q"
              defaultValue={keyword}
              aria-label="Vị trí hoặc doanh nghiệp"
              placeholder="Vị trí hoặc doanh nghiệp"
            />
            <select
              className="review-field"
              name="area"
              aria-label="Khu vực"
              defaultValue={area}
            >
              <option value="">Tất cả khu vực</option>
              {areas.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <select
              className="review-field"
              name="day"
              aria-label="Ngày làm"
              defaultValue={day}
            >
              <option value="">Tất cả ngày</option>
              {days.map((item) => (
                <option value={item} key={item}>
                  {formatDay(item)}
                </option>
              ))}
            </select>
            <button className="review-button">
              <Search size={16} /> Tìm việc
            </button>
          </form>
        </div>
      </section>
      <section className="review-wrap py-8" aria-labelledby="available-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="review-subtitle" id="available-title">
            Tin tuyển dụng
          </h2>
          <span className="review-muted" role="status">
            {visible.length} kết quả
          </span>
        </div>
        {visible.length === 0 ? (
          <div className="review-panel">
            <p>Chưa có ca phù hợp với bộ lọc.</p>
            <Link className="review-secondary mt-3" to="/jobs/casual">
              Xóa bộ lọc
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((job) => {
              const shifts = job.shifts.filter(
                (shift) => !day || shift.day === day,
              );
              return (
                <Link
                  className="review-panel review-list-link flex flex-col gap-3"
                  key={job.id}
                  to={{
                    pathname: "/jobs/casual/" + job.id,
                    search: day ? "?" + new URLSearchParams({ day }) : "",
                  }}
                >
                  <span className="review-muted">{job.company}</span>
                  <h3 className="review-subtitle">{job.title}</h3>
                  <span className="review-muted flex items-center gap-1.5">
                    <MapPin size={15} />
                    {job.address}
                  </span>
                  <div className="mt-auto flex flex-wrap items-center gap-2">
                    <span className="review-chip">
                      Từ{" "}
                      {formatPay(Math.min(...shifts.map((shift) => shift.pay)))}
                      /ca
                    </span>
                    <span className="review-chip">
                      <CalendarDays size={14} />{" "}
                      {shifts.filter((shift) => shift.openings > 0).length} ca
                      còn chỗ
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-sm font-semibold text-[#007638]">
                    Xem ca <ArrowRight size={15} />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export function ShiftOptions({
  shifts,
  selected,
  onChange,
}: {
  shifts: Shift[];
  selected: string[];
  onChange: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      {[...new Set(shifts.map((shift) => shift.day))].sort().map((day) => (
        <fieldset className="space-y-2" key={day}>
          <legend className="mb-2 font-bold">{formatDay(day)}</legend>
          {shifts
            .filter((shift) => shift.day === day)
            .map((shift) => (
              <label
                key={shift.id}
                className={
                  "flex items-center justify-between gap-3 rounded-lg border p-3 " +
                  (selected.includes(shift.id)
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-emerald-100")
                }
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selected.includes(shift.id)}
                    onChange={() => onChange(shift.id)}
                    disabled={shift.openings === 0}
                    className="h-4 w-4 accent-[#009643]"
                  />
                  <span>
                    <strong className="block text-sm">
                      {shift.start} – {shift.end}
                      {shift.end <= shift.start ? " (+1 ngày)" : ""}
                    </strong>
                    <small className="review-muted">
                      {shift.openings
                        ? "Còn " + shift.openings + " chỗ"
                        : "Đã đủ người"}
                    </small>
                  </span>
                </span>
                <span className="text-sm font-semibold">
                  {formatPay(shift.pay)}
                </span>
              </label>
            ))}
        </fieldset>
      ))}
    </div>
  );
}

export function WorkerJobDetail() {
  const { postingId } = useParams();
  const [params] = useSearchParams();
  const {
    jobs,
    applications,
    setApplications,
    selection,
    setSelection,
    profiles,
  } = useReview();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [allDays, setAllDays] = useState(false);
  const [error, setError] = useState("");
  const job = jobs.find((item) => item.id === postingId && !item.internal);
  if (!job)
    return (
      <main className="review-wrap py-8">
        <div className="review-panel">
          <h1 className="review-subtitle">Không tìm thấy tin tuyển dụng</h1>
          <Link className="review-secondary mt-4" to="/jobs/casual">
            Về trang tìm việc
          </Link>
        </div>
      </main>
    );
  const currentJob = job;
  const selected = selection?.jobId === job.id ? selection.shifts : [];
  const chosen = job.shifts.filter((shift) => selected.includes(shift.id));
  const previous =
    user &&
    applications.find(
      (item) =>
        item.workerId === user.id &&
        item.jobId === job.id &&
        ["pending", "accepted"].includes(item.status),
    );
  const day = allDays ? "" : params.get("day");
  const visible = day
    ? job.shifts.filter((shift) => shift.day === day)
    : job.shifts;

  function toggle(id: string) {
    setError("");
    const shift = currentJob.shifts.find((item) => item.id === id);
    if (!shift || shift.openings === 0) return;
    if (
      !selected.includes(id) &&
      chosen.some((item) => overlapping(item, shift))
    ) {
      setError("Ca này trùng giờ với một ca đã chọn.");
      return;
    }
    setSelection({
      jobId: currentJob.id,
      shifts: selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
    });
  }

  function apply() {
    if (!selected.length || previous) return;
    if (!user?.profileTypes.includes("WORKER")) {
      navigate(
        loginPath(
          "WORKER",
          "/jobs/casual/" + currentJob.id + (params.size ? "?" + params : ""),
        ),
      );
      return;
    }
    const confirmed = applications
      .filter((item) => item.workerId === user.id && item.status === "accepted")
      .flatMap(
        (item) =>
          jobs
            .find((entry) => entry.id === item.jobId)
            ?.shifts.filter((shift) => item.shifts.includes(shift.id)) ?? [],
      );
    if (
      chosen.some((shift) => confirmed.some((item) => overlapping(item, shift)))
    ) {
      setError("Ca đã chọn trùng với lịch làm việc của bạn.");
      return;
    }
    const id = crypto.randomUUID();
    setApplications((items) => [
      ...items,
      {
        id,
        workerId: user.id,
        workerName: profiles[user.id]?.fullName ?? user.fullName,
        jobId: currentJob.id,
        shifts: selected,
        status: "pending",
      },
    ]);
    setSelection(null);
    navigate("/applications/" + id);
  }

  return (
    <main className="review-wrap py-8">
      <Link
        to="/jobs/casual"
        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#007638]"
      >
        <ArrowLeft size={16} /> Tìm việc
      </Link>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <article className="review-panel">
            <p className="review-muted mb-2">{job.company}</p>
            <h1 className="review-title">{job.title}</h1>
            <p className="review-muted mt-3 flex items-center gap-2">
              <MapPin size={16} />
              {job.address}
            </p>
            <p className="mt-4 leading-relaxed">{job.description}</p>
          </article>
          <section className="review-panel">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="review-subtitle">Lịch tuyển dụng</h2>
              {day && (
                <button
                  className="review-secondary"
                  type="button"
                  onClick={() => setAllDays(true)}
                >
                  Tất cả ngày
                </button>
              )}
            </div>
            {visible.length ? (
              <ShiftOptions
                shifts={visible}
                selected={selected}
                onChange={toggle}
              />
            ) : (
              <p className="review-muted">Không có ca trong ngày này.</p>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm font-medium text-red-700">
                {error}
              </p>
            )}
          </section>
        </div>
        <aside className="review-panel lg:sticky lg:top-4">
          <h2 className="review-subtitle">
            Ca đã chọn <span className="review-chip">{chosen.length}</span>
          </h2>
          {chosen.length ? (
            <ul className="my-4 space-y-2">
              {chosen.map((shift) => (
                <li
                  className="flex items-center justify-between gap-2 text-sm"
                  key={shift.id}
                >
                  <span className="flex items-center gap-1.5">
                    <Clock3 size={14} /> {formatDay(shift.day)} · {shift.start}–
                    {shift.end}
                  </span>
                  <button
                    className="text-[#007638] hover:underline"
                    type="button"
                    onClick={() => toggle(shift.id)}
                  >
                    Bỏ chọn
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="review-muted my-4">
              Chọn ca phù hợp trong lịch tuyển dụng.
            </p>
          )}
          {previous ? (
            <Link
              className="review-secondary w-full"
              to={"/applications/" + previous.id}
            >
              Xem đơn ứng tuyển
            </Link>
          ) : (
            <button
              className="review-button w-full"
              disabled={!chosen.length}
              onClick={apply}
            >
              Ứng tuyển ngay <ArrowRight size={16} />
            </button>
          )}
        </aside>
      </div>
    </main>
  );
}
