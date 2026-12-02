import { CalendarDays, MessageSquare, Pin, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useReview } from "./review-context";
import {
  formatDay,
  formatPay,
  overlapping,
  statusLabels,
  type Application,
  type Job,
} from "./review-data";
import { ShiftOptions } from "./WorkerJobs";
import { ReviewMessages } from "./ReviewMessages";

export function ShiftSummary({ job, ids }: { job: Job; ids: string[] }) {
  return (
    <ul className="divide-y divide-emerald-100">
      {job.shifts
        .filter((shift) => ids.includes(shift.id))
        .map((shift) => (
          <li
            key={shift.id}
            className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
          >
            <span>
              {formatDay(shift.day)} · {shift.start}–{shift.end}
              {shift.end <= shift.start ? " (+1 ngày)" : ""}
            </span>
            <strong>{formatPay(shift.pay)}</strong>
          </li>
        ))}
    </ul>
  );
}

function EditShifts({
  application,
  job,
}: {
  application: Application;
  job: Job;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(application.shifts);
  const [error, setError] = useState("");
  const { jobs, applications, setApplications } = useReview();
  const confirmed = applications
    .filter(
      (item) =>
        item.workerId === application.workerId && item.status === "accepted",
    )
    .flatMap(
      (item) =>
        jobs
          .find((entry) => entry.id === item.jobId)
          ?.shifts.filter((shift) => item.shifts.includes(shift.id)) ?? [],
    );

  function toggle(id: string) {
    setError("");
    if (selected.includes(id)) {
      setSelected(selected.filter((item) => item !== id));
      return;
    }
    const added = job.shifts.find((shift) => shift.id === id);
    if (!added || added.openings === 0) return;
    if (
      [
        ...job.shifts.filter((shift) => selected.includes(shift.id)),
        ...confirmed,
      ].some((shift) => overlapping(shift, added))
    ) {
      setError("Ca này trùng giờ với một ca khác.");
      return;
    }
    setSelected([...selected, id]);
  }

  function save() {
    if (!selected.length) return;
    setApplications((items) =>
      items.map((item) =>
        item.id === application.id && item.status === "pending"
          ? { ...item, shifts: selected }
          : item,
      ),
    );
    dialog.current?.close();
  }

  return (
    <>
      <button
        className="review-secondary"
        type="button"
        onClick={() => {
          setSelected(application.shifts);
          setError("");
          dialog.current?.showModal();
        }}
      >
        Chỉnh sửa ca
      </button>
      <dialog
        ref={dialog}
        className="review-dialog review-panel"
        aria-labelledby="edit-shifts-title"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="review-subtitle" id="edit-shifts-title">
            Chỉnh sửa ca ứng tuyển
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        <ShiftOptions
          shifts={job.shifts}
          selected={selected}
          onChange={toggle}
        />
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          className="review-button mt-4"
          disabled={!selected.length}
          type="button"
          onClick={save}
        >
          Lưu thay đổi
        </button>
      </dialog>
    </>
  );
}

export function WorkerWorkspace({
  tab,
}: {
  tab: "applications" | "schedule" | "messages";
}) {
  const { applicationId } = useParams();
  const { user } = useAuth();
  const { jobs, applications, setApplications } = useReview();
  const visible = applications.filter(
    (item) =>
      item.workerId === user?.id &&
      (tab !== "schedule" || item.status === "accepted"),
  );
  const titles = {
    applications: "Đơn ứng tuyển",
    schedule: "Lịch làm việc",
    messages: "Tin nhắn",
  };
  const empty = {
    applications: "Bạn chưa có đơn ứng tuyển.",
    schedule: "Bạn chưa có ca được duyệt.",
    messages: "Cuộc trò chuyện theo đơn sẽ xuất hiện tại đây.",
  };
  const detail = applicationId
    ? visible.find((item) => item.id === applicationId)
    : undefined;
  const job = jobs.find((item) => item.id === detail?.jobId);

  return (
    <main className="review-wrap py-8">
      <h1 className="review-title mb-6">{titles[tab]}</h1>
      {applicationId && (!detail || !job) ? (
        <div className="review-panel">
          <p>Không tìm thấy đơn ứng tuyển.</p>
          <Link
            className="review-secondary mt-3"
            to={tab === "messages" ? "/worker/messages" : "/applications"}
          >
            Quay lại
          </Link>
        </div>
      ) : detail && job ? (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
          <section className="review-panel">
            <Link
              className="mb-4 inline-block text-sm font-semibold text-[#007638]"
              to={tab === "messages" ? "/worker/messages" : "/applications"}
            >
              ← Quay lại danh sách
            </Link>
            <h2 className="review-subtitle">{job.title}</h2>
            <p className="review-muted mt-1">{job.company}</p>
            {tab === "messages" ? (
              <ReviewMessages
                key={detail.id}
                applicationId={detail.id}
                sender="worker"
              />
            ) : (
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  className="review-secondary"
                  to={"/worker/messages/" + detail.id}
                >
                  <MessageSquare size={16} /> Mở tin nhắn
                </Link>
                {detail.status === "pending" && (
                  <button
                    className="review-secondary"
                    onClick={() => {
                      if (window.confirm("Bạn muốn rút đơn ứng tuyển này?"))
                        setApplications((items) =>
                          items.map((item) =>
                            item.id === detail.id && item.status === "pending"
                              ? { ...item, status: "withdrawn" }
                              : item,
                          ),
                        );
                    }}
                  >
                    Rút đơn
                  </button>
                )}
              </div>
            )}
          </section>
          <aside className="review-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="review-subtitle flex items-center gap-2">
                {tab === "messages" ? (
                  <Pin size={17} />
                ) : (
                  <CalendarDays size={17} />
                )}{" "}
                Ca ứng tuyển
              </h2>
              <span className="review-chip">{statusLabels[detail.status]}</span>
            </div>
            <ShiftSummary job={job} ids={detail.shifts} />
            <div className="mt-3 flex flex-wrap gap-2">
              {tab === "messages" && (
                <Link
                  className="review-secondary"
                  to={"/applications/" + detail.id}
                >
                  Xem đơn
                </Link>
              )}
              {detail.status === "pending" && (
                <EditShifts key={detail.id} application={detail} job={job} />
              )}
            </div>
          </aside>
        </div>
      ) : visible.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map((item) => {
            const job = jobs.find((entry) => entry.id === item.jobId);
            if (!job) return null;
            const url =
              tab === "messages" ? "/worker/messages/" : "/applications/";
            return (
              <article className="review-panel" key={item.id}>
                <span className="review-chip">{statusLabels[item.status]}</span>
                <h2 className="review-subtitle mt-2">
                  <Link className="hover:underline" to={url + item.id}>
                    {job.title}
                  </Link>
                </h2>
                <p className="review-muted mt-1">{job.company}</p>
                <ShiftSummary job={job} ids={item.shifts} />
              </article>
            );
          })}
        </div>
      ) : (
        <div className="review-panel">
          <p>{empty[tab]}</p>
          <Link className="review-secondary mt-3" to="/jobs/casual">
            Tìm việc
          </Link>
        </div>
      )}
    </main>
  );
}

export function WorkerProfileReview() {
  const { user } = useAuth();
  const { profiles, setProfiles } = useReview();
  const id = user?.id ?? "";
  const profile = profiles[id];
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const fullName = String(values.get("fullName") ?? "").trim();
    if (fullName.length < 2) {
      setInvalid(true);
      setMessage("Vui lòng nhập họ và tên.");
      return;
    }
    setProfiles((existing) => ({
      ...existing,
      [id]: {
        fullName,
        birth: String(values.get("birth") ?? ""),
        residence: String(values.get("residence") ?? "").trim(),
        preferredArea: String(values.get("preferredArea") ?? "").trim(),
      },
    }));
    setInvalid(false);
    setMessage("Đã lưu hồ sơ trong bản duyệt.");
  }

  return (
    <main className="review-wrap py-8">
      <h1 className="review-title mb-6">Hồ sơ người lao động</h1>
      <form
        onSubmit={save}
        className="review-panel grid max-w-2xl gap-4 sm:grid-cols-2"
      >
        <label className="grid gap-1.5 text-sm font-semibold">
          Họ và tên
          <input
            className="review-field"
            name="fullName"
            defaultValue={profile?.fullName ?? user?.fullName}
            maxLength={120}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Ngày sinh
          <input
            className="review-field"
            name="birth"
            type="date"
            max={new Date().toLocaleDateString("sv-SE", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
            defaultValue={profile?.birth ?? user?.dateOfBirth ?? ""}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Nơi ở hiện tại
          <input
            className="review-field"
            name="residence"
            defaultValue={profile?.residence}
            placeholder="Ví dụ: TP. Hồ Chí Minh"
            maxLength={120}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Khu vực muốn làm việc
          <input
            className="review-field"
            name="preferredArea"
            defaultValue={profile?.preferredArea}
            placeholder="Ví dụ: Phường Hải Châu"
            maxLength={120}
          />
        </label>
        {message && (
          <p
            className={
              invalid
                ? "text-sm text-red-700 sm:col-span-2"
                : "review-muted sm:col-span-2"
            }
            role={invalid ? "alert" : "status"}
          >
            {message}
          </p>
        )}
        <button className="review-button justify-self-start">Lưu hồ sơ</button>
      </form>
    </main>
  );
}
