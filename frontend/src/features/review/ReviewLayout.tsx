import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { WorkShiftLogo } from "@/components/brand/WorkShiftLogo";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { loginPath } from "@/features/auth/lib/navigation";
import {
  internalJobs,
  publicJobs,
  type Application,
  type WorkerDetails,
} from "./review-data";
import type { ReviewState } from "./review-context";
import "./review.css";

export function ReviewLayout() {
  const { pathname, search, hash } = useLocation();
  const { hydrate, logout, user } = useAuth();
  const [jobs, setJobs] = useState([...publicJobs, ...internalJobs]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [messages, setMessages] = useState<ReviewState["messages"]>({});
  const [profiles, setProfiles] = useState<Record<string, WorkerDetails>>({});
  const [selection, setSelection] = useState<ReviewState["selection"]>(null);
  const employer = pathname.startsWith("/employer");
  const admin = pathname.startsWith("/admin");
  const employerAccount = user?.profileTypes.includes("EMPLOYER");
  const workerAccount = user?.profileTypes.includes("WORKER");
  const links = admin
    ? []
    : employer
      ? employerAccount
        ? [
            ["/employer/dashboard", "Tổng quan"],
            ["/employer/job-postings", "Tin tuyển dụng"],
            ["/employer/applications", "Ứng viên"],
            ["/employer/departments", "Bộ phận"],
          ]
        : []
      : [
          ["/jobs/casual", "Tìm việc"],
          ...(workerAccount
            ? [
                ["/applications", "Đơn ứng tuyển"],
                ["/worker/schedule", "Lịch làm việc"],
                ["/worker/messages", "Tin nhắn"],
                ["/profile/worker", "Hồ sơ"],
              ]
            : []),
        ];

  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  return (
    <div className="review-shell">
      <header className="review-header">
        <div className="review-header-inner">
          <Link
            to={admin ? "/admin" : employer ? "/employers" : "/jobs/casual"}
          >
            <WorkShiftLogo size="sm" inverse />
          </Link>
          <nav aria-label="Điều hướng chính">
            {links.map(([to, title]) => (
              <NavLink key={to} to={to} end={to === "/jobs/casual"}>
                {title}
              </NavLink>
            ))}
          </nav>
          <div className="review-header-actions">
            {!admin && (
              <Link to={employer ? "/jobs/casual" : "/employers"}>
                {employer ? "Người lao động" : "Nhà tuyển dụng"}
              </Link>
            )}
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setSelection(null);
                  void logout();
                }}
              >
                Đăng xuất
              </button>
            ) : (
              !admin && (
                <Link
                  className="review-button"
                  to={loginPath(
                    employer ? "EMPLOYER" : "WORKER",
                    pathname + search + hash,
                  )}
                >
                  Đăng nhập
                </Link>
              )
            )}
          </div>
        </div>
      </header>
      <Outlet
        context={
          {
            jobs,
            setJobs,
            applications,
            setApplications,
            messages,
            setMessages,
            profiles,
            setProfiles,
            selection,
            setSelection,
          } satisfies ReviewState
        }
      />
      {!admin && (
        <footer className="review-footer">
          <div className="review-wrap">
            <span>WorkShift</span>
            <small>Bản duyệt giao diện · Dữ liệu minh họa</small>
          </div>
        </footer>
      )}
    </div>
  );
}
