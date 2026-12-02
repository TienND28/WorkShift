import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  Pin,
  UsersRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useReview } from "./review-context";
import {
  departments,
  overlapping,
  statusLabels,
  type Application,
  type Shift,
} from "./review-data";
import { ShiftSummary } from "./WorkerWorkspace";
import { ReviewMessages } from "./ReviewMessages";

export function EmployerLanding() {
  return (
    <main>
      <section className="review-hero">
        <div className="review-wrap">
          <h1 className="review-title max-w-2xl">Tuyển người theo ca</h1>
          <p className="review-muted mt-3">
            Đăng lịch tuyển, xem ứng viên theo từng ca và điều phối nhân sự.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link className="review-button" to="/employer/dashboard">
              Vào trang quản lý <ArrowRight size={16} />
            </Link>
            <Link className="review-secondary" to="/employers/register">
              Tạo tài khoản
            </Link>
          </div>
        </div>
      </section>
      <section className="review-wrap grid gap-3 py-8 sm:grid-cols-3">
        {[
          [
            CalendarDays,
            "Lịch tuyển dụng",
            "Đăng nhiều ca trong cùng một tin.",
          ],
          [
            UsersRound,
            "Ứng viên theo ca",
            "Xem chính xác những ca ứng viên chọn.",
          ],
          [
            BriefcaseBusiness,
            "Tuyển dụng nội bộ",
            "Đăng tin trong từng bộ phận.",
          ],
        ].map(([Icon, title, description]) => {
          const SectionIcon = Icon as typeof CalendarDays;
          return (
            <article className="review-panel" key={String(title)}>
              <SectionIcon size={21} color="#009643" />
              <h2 className="review-subtitle mt-3">{String(title)}</h2>
              <p className="review-muted mt-2">{String(description)}</p>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export function EmployerDashboard() {
  const { jobs, applications } = useReview();
  return (
    <main className="review-wrap py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="review-muted mb-1">Mộc Events</p>
          <h1 className="review-title">Tổng quan tuyển dụng</h1>
        </div>
        <Link className="review-button" to="/employer/job-postings/new">
          Đăng tin tuyển dụng
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          [
            "/employer/job-postings",
            "Tin công khai",
            jobs.filter((job) => !job.internal).length,
          ],
          [
            "/employer/applications",
            "Đơn chờ xử lý",
            applications.filter((item) => item.status === "pending").length,
          ],
          ["/employer/departments", "Bộ phận", departments.length],
        ].map(([to, label, amount]) => (
          <Link
            className="review-panel review-list-link"
            key={to}
            to={String(to)}
          >
            <p className="review-muted">{label}</p>
            <p className="mt-2 text-3xl font-bold text-[#0a4b3e]">{amount}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function EmployerPostings() {
  const { jobs } = useReview();
  return (
    <main className="review-wrap py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="review-title">Tin tuyển dụng công khai</h1>
        <Link className="review-button" to="/employer/job-postings/new">
          Đăng tin tuyển dụng
        </Link>
      </div>
      <div className="space-y-3">
        {jobs
          .filter((job) => !job.internal)
          .map((job) => (
            <article
              className="review-panel flex flex-wrap items-center justify-between gap-3"
              key={job.id}
            >
              <div>
                <h2 className="review-subtitle">{job.title}</h2>
                <p className="review-muted mt-1">
                  {job.address} · {job.shifts.length} ca
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  className="review-secondary"
                  to={"/jobs/casual/" + job.id}
                >
                  Xem tin
                </Link>
                <Link
                  className="review-secondary"
                  to={
                    "/employer/applications?" +
                    new URLSearchParams({ job: job.id })
                  }
                >
                  Xem ứng viên
                </Link>
              </div>
            </article>
          ))}
      </div>
    </main>
  );
}

export function EmployerApplications() {
  const { jobs, setJobs, applications, setApplications } = useReview();
  const [params, setParams] = useSearchParams();
  const [error, setError] = useState("");
  const filter = params.get("job") ?? "";
  const status = params.get("status") ?? "";
  const visible = applications.filter(
    (item) =>
      (!filter || item.jobId === filter) && (!status || item.status === status),
  );

  function update(application: Application, status: "accepted" | "rejected") {
    if (application.status !== "pending") return;
    const job = jobs.find((item) => item.id === application.jobId);
    if (!job) return;
    const shifts = job.shifts.filter((shift) =>
      application.shifts.includes(shift.id),
    );
    if (status === "accepted") {
      const confirmed = applications
        .filter(
          (item) =>
            item.workerId === application.workerId &&
            item.status === "accepted",
        )
        .flatMap(
          (item) =>
            jobs
              .find((entry) => entry.id === item.jobId)
              ?.shifts.filter((shift) => item.shifts.includes(shift.id)) ?? [],
        );
      if (
        shifts.some(
          (shift) =>
            !shift.openings ||
            confirmed.some((item) => overlapping(shift, item)),
        )
      ) {
        setError(
          "Đơn có ca đã đủ người hoặc trùng với lịch làm việc của ứng viên.",
        );
        return;
      }
      setJobs((items) =>
        items.map((item) =>
          item.id !== job.id
            ? item
            : {
                ...item,
                shifts: item.shifts.map((shift) =>
                  application.shifts.includes(shift.id)
                    ? { ...shift, openings: shift.openings - 1 }
                    : shift,
                ),
              },
        ),
      );
    }
    setError("");
    setApplications((items) =>
      items.map((item) =>
        item.id === application.id ? { ...item, status } : item,
      ),
    );
  }

  return (
    <main className="review-wrap py-8">
      <h1 className="review-title mb-6">Ứng viên theo ca</h1>
      <div className="mb-4 grid gap-2 sm:grid-cols-2">
        <select
          className="review-field"
          aria-label="Tin tuyển dụng"
          value={filter}
          onChange={(event) => setParams({ job: event.target.value, status })}
        >
          <option value="">Tất cả tin</option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title}
            </option>
          ))}
        </select>
        <select
          className="review-field"
          aria-label="Trạng thái đơn"
          value={status}
          onChange={(event) =>
            setParams({ job: filter, status: event.target.value })
          }
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p className="mb-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {!visible.length ? (
        <div className="review-panel">Chưa có đơn ứng tuyển phù hợp.</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map((item) => {
            const job = jobs.find((job) => job.id === item.jobId);
            return (
              job && (
                <article className="review-panel" key={item.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="review-subtitle">{item.workerName}</h2>
                    <span className="review-chip">
                      {statusLabels[item.status]}
                    </span>
                  </div>
                  <p className="review-muted mt-1">{job.title}</p>
                  <ShiftSummary job={job} ids={item.shifts} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.status === "pending" && (
                      <>
                        <button
                          className="review-button"
                          onClick={() => update(item, "accepted")}
                        >
                          Duyệt đơn
                        </button>
                        <button
                          className="review-secondary"
                          onClick={() => update(item, "rejected")}
                        >
                          Từ chối
                        </button>
                      </>
                    )}
                    <Link
                      className="review-secondary"
                      to={"/employer/messages/" + item.id}
                    >
                      Mở tin nhắn
                    </Link>
                  </div>
                </article>
              )
            );
          })}
        </div>
      )}
    </main>
  );
}

export function EmployerApplicationMessages() {
  const { applicationId } = useParams();
  const { jobs, applications } = useReview();
  const application = applications.find((item) => item.id === applicationId);
  const job = jobs.find((item) => item.id === application?.jobId);
  return (
    <main className="review-wrap py-8">
      <Link
        className="text-sm font-semibold text-[#007638]"
        to="/employer/applications"
      >
        ← Ứng viên
      </Link>
      <h1 className="review-title my-4">Tin nhắn</h1>
      {application && job ? (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
          <section className="review-panel">
            <h2 className="review-subtitle">{application.workerName}</h2>
            <p className="review-muted mt-1">{job.title}</p>
            <ReviewMessages
              key={application.id}
              applicationId={application.id}
              sender="employer"
            />
          </section>
          <aside className="review-panel">
            <h2 className="review-subtitle flex items-center gap-2">
              <Pin size={17} /> Ca ứng tuyển
            </h2>
            <ShiftSummary job={job} ids={application.shifts} />
            <Link
              className="review-secondary mt-2"
              to={
                "/employer/applications?" + new URLSearchParams({ job: job.id })
              }
            >
              Xem đơn tuyển dụng
            </Link>
          </aside>
        </div>
      ) : (
        <p className="review-panel">Không tìm thấy cuộc trò chuyện.</p>
      )}
    </main>
  );
}

const emptyShift = () => ({
  key: crypto.randomUUID(),
  day: "",
  start: "",
  end: "",
  pay: "",
  openings: "1",
});
type ShiftDraft = ReturnType<typeof emptyShift>;

export function EmployerCreatePosting() {
  const [params] = useSearchParams();
  const department = departments.find(
    (item) => item.id === params.get("department"),
  );
  const { setJobs } = useReview();
  const navigate = useNavigate();
  const [rows, setRows] = useState([emptyShift()]);
  const [error, setError] = useState("");
  const fields = [
    ["day", "Ngày làm", "date"],
    ["start", "Bắt đầu", "time"],
    ["end", "Kết thúc", "time"],
    ["pay", "Thu nhập mỗi ca (đ)", "number"],
    ["openings", "Số người", "number"],
  ] as const;

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const label = (key: string) => String(data.get(key) ?? "").trim();
    if (!["title", "area", "address", "description"].every(label)) {
      setError("Vui lòng điền đầy đủ thông tin tuyển dụng.");
      return;
    }
    const today = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
    const shifts: Shift[] = rows.map((row) => ({
      id: row.key,
      day: row.day,
      start: row.start,
      end: row.end,
      pay: Number(row.pay),
      openings: Number(row.openings),
    }));
    if (
      rows.some(
        (row) =>
          !row.day ||
          row.day < today ||
          !row.start ||
          !row.end ||
          row.start === row.end ||
          !Number.isSafeInteger(Number(row.pay)) ||
          Number(row.pay) <= 0 ||
          !Number.isSafeInteger(Number(row.openings)) ||
          Number(row.openings) <= 0,
      )
    ) {
      setError("Kiểm tra ngày làm, giờ, thu nhập và số người của từng ca.");
      return;
    }
    const timings = shifts.map((shift) =>
      JSON.stringify([shift.day, shift.start, shift.end]),
    );
    if (new Set(timings).size !== timings.length) {
      setError("Tin có hai dòng ca cùng ngày và khung giờ.");
      return;
    }
    setJobs((items) => [
      ...items,
      {
        id: crypto.randomUUID(),
        title: label("title"),
        company: "Mộc Events",
        area: label("area"),
        address: label("address"),
        description: label("description"),
        department: department?.name ?? "",
        internal: Boolean(department),
        shifts,
      },
    ]);
    navigate(
      department
        ? "/employer/departments/" + department.id
        : "/employer/job-postings",
    );
  }

  return (
    <main className="review-wrap py-8">
      <h1 className="review-title mb-6">
        {department ? "Đăng tin nội bộ" : "Đăng tin tuyển dụng"}
      </h1>
      <form className="review-panel grid gap-4" onSubmit={publish} noValidate>
        {department && (
          <p className="review-muted">Bộ phận {department.name}</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["title", "Vị trí tuyển"],
            ["area", "Tỉnh hoặc thành phố"],
            ["address", "Địa điểm làm việc"],
          ].map(([name, label]) => (
            <label key={name} className="grid gap-1 text-sm font-semibold">
              {label}
              <input className="review-field" name={name} maxLength={120} />
            </label>
          ))}
          <label className="grid gap-1 text-sm font-semibold">
            Mô tả công việc
            <textarea
              className="review-field"
              name="description"
              rows={2}
              maxLength={1000}
            />
          </label>
        </div>
        <h2 className="review-subtitle">Lịch tuyển dụng</h2>
        {rows.map((row, index) => (
          <fieldset
            className="rounded-lg border border-emerald-100 p-3"
            key={row.key}
          >
            <legend className="px-1 text-sm font-bold">Ca {index + 1}</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {fields.map(([field, label, type]) => (
                <label key={field} className="grid gap-1 text-sm font-semibold">
                  {label}
                  <input
                    className="review-field"
                    type={type}
                    min={type === "number" ? 1 : undefined}
                    value={row[field]}
                    onChange={(event) =>
                      setRows((items) =>
                        items.map((item): ShiftDraft =>
                          item.key === row.key
                            ? { ...item, [field]: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
            {rows.length > 1 && (
              <button
                className="mt-2 text-sm text-[#007638] hover:underline"
                onClick={() =>
                  setRows((items) =>
                    items.filter((item) => item.key !== row.key),
                  )
                }
                type="button"
              >
                Bỏ ca
              </button>
            )}
          </fieldset>
        ))}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            className="review-secondary"
            type="button"
            onClick={() => setRows((items) => [...items, emptyShift()])}
          >
            Thêm ca
          </button>
          <button className="review-button">Đăng tin</button>
        </div>
      </form>
    </main>
  );
}

export function EmployerDepartments() {
  const { departmentId } = useParams();
  const { jobs } = useReview();
  const department = departments.find((item) => item.id === departmentId);
  const [tab, setTab] = useState("postings");
  const [feedback, setFeedback] = useState("");
  const [invitations, setInvitations] = useState<Record<string, string[]>>({});
  const [departmentWorkers, setDepartmentWorkers] = useState<
    Record<string, string[]>
  >({});
  const roster = [...new Set(departments.flatMap((item) => item.employees))];
  const members = department
    ? [...department.employees, ...(departmentWorkers[department.id] ?? [])]
    : [];

  if (!department)
    return (
      <main className="review-wrap py-8">
        <h1 className="review-title mb-6">Bộ phận</h1>
        {departmentId ? (
          <div className="review-panel">
            <p>Không tìm thấy bộ phận.</p>
            <Link className="review-secondary mt-3" to="/employer/departments">
              Quay lại
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {departments.map((item) => (
              <Link
                className="review-panel review-list-link"
                key={item.id}
                to={"/employer/departments/" + item.id}
              >
                <h2 className="review-subtitle">{item.name}</h2>
                <p className="review-muted mt-2">
                  {item.employees.length +
                    (departmentWorkers[item.id]?.length ?? 0)}{" "}
                  người lao động
                </p>
              </Link>
            ))}
          </div>
        )}
      </main>
    );

  const postings = jobs.filter(
    (job) => job.internal && job.department === department.name,
  );
  const pending = invitations[department.id] ?? [];
  return (
    <main className="review-wrap py-8">
      <Link
        className="text-sm font-semibold text-[#007638]"
        to="/employer/departments"
      >
        ← Bộ phận
      </Link>
      <h1 className="review-title my-4">{department.name}</h1>
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Mục trong bộ phận">
        {[
          ["postings", "Tin tuyển nội bộ"],
          ["members", "Thành viên"],
        ].map(([key, title]) => (
          <button
            key={key}
            className={tab === key ? "review-button" : "review-secondary"}
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key);
              setFeedback("");
            }}
          >
            {title}
          </button>
        ))}
      </div>
      {tab === "postings" ? (
        <section className="review-panel">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="review-subtitle">Tin tuyển nội bộ</h2>
            <Link
              className="review-button"
              to={
                "/employer/job-postings/new?" +
                new URLSearchParams({ department: department.id })
              }
            >
              Đăng tin nội bộ
            </Link>
          </div>
          {postings.length ? (
            <ul className="divide-y divide-emerald-100">
              {postings.map((job) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                  key={job.id}
                >
                  <div>
                    <strong>{job.title}</strong>
                    <p className="review-muted">{job.shifts.length} ca</p>
                  </div>
                  <Link
                    className="review-secondary"
                    to={
                      "/employer/applications?" +
                      new URLSearchParams({ job: job.id })
                    }
                  >
                    Xem ứng viên
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="review-muted">
              Chưa có tin tuyển dụng trong bộ phận.
            </p>
          )}
        </section>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <section className="review-panel">
            <h2 className="review-subtitle mb-3">Thành viên bộ phận</h2>
            <ul className="space-y-2 text-sm">
              {department.recruiters.map((name) => (
                <li key={name} className="flex justify-between gap-2">
                  {name}
                  <span className="review-chip">Quản lý bộ phận</span>
                </li>
              ))}
              {members.map((name) => (
                <li key={name} className="flex justify-between gap-2">
                  {name}
                  <span className="review-chip">Người lao động</span>
                </li>
              ))}
            </ul>
            <form
              className="mt-4 flex flex-wrap gap-2 sm:flex-nowrap"
              onSubmit={(event) => {
                event.preventDefault();
                const worker = String(
                  new FormData(event.currentTarget).get("worker") ?? "",
                );
                if (!roster.includes(worker) || members.includes(worker)) {
                  setFeedback("Vui lòng chọn người lao động trong tổ chức.");
                  return;
                }
                setDepartmentWorkers((items) => ({
                  ...items,
                  [department.id]: [...(items[department.id] ?? []), worker],
                }));
                setFeedback("Đã thêm thành viên trong bản duyệt.");
                event.currentTarget.reset();
              }}
            >
              <select
                className="review-field"
                aria-label="Người lao động trong tổ chức"
                name="worker"
                defaultValue=""
              >
                <option value="">Chọn người lao động</option>
                {roster
                  .filter((worker) => !members.includes(worker))
                  .map((worker) => (
                    <option key={worker}>{worker}</option>
                  ))}
              </select>
              <button className="review-secondary shrink-0">
                Thêm vào bộ phận
              </button>
            </form>
          </section>
          <section className="review-panel">
            <h2 className="review-subtitle mb-3">Mời nhà tuyển dụng</h2>
            <form
              className="flex flex-wrap gap-2 sm:flex-nowrap"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                const email = String(
                  new FormData(event.currentTarget).get("email") ?? "",
                )
                  .trim()
                  .toLowerCase();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                  setFeedback("Vui lòng nhập địa chỉ email hợp lệ.");
                  return;
                }
                if (pending.includes(email)) {
                  setFeedback("Email này đã có lời mời chờ xác nhận.");
                  return;
                }
                setInvitations((items) => ({
                  ...items,
                  [department.id]: [...(items[department.id] ?? []), email],
                }));
                setFeedback("Đã tạo lời mời mẫu.");
                event.currentTarget.reset();
              }}
            >
              <input
                className="review-field"
                name="email"
                type="email"
                aria-label="Email nhà tuyển dụng"
                placeholder="Email nhà tuyển dụng"
                maxLength={254}
              />
              <button className="review-button shrink-0">Tạo lời mời</button>
            </form>
            {pending.map((email) => (
              <div
                key={email}
                className="mt-3 flex flex-wrap justify-between gap-2 text-sm"
              >
                <span>{email}</span>
                <span className="review-chip">Chờ xác nhận</span>
              </div>
            ))}
          </section>
          {feedback && (
            <p role="status" className="review-muted">
              {feedback}
            </p>
          )}
        </div>
      )}
    </main>
  );
}
