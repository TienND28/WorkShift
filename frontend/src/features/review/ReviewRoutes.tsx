import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { AccountAccessPage } from "@/features/auth/pages/AccountAccessPage";
import { ReviewLayout } from "./ReviewLayout";
import { WorkerJobDetail, WorkerJobs } from "./WorkerJobs";
import { WorkerProfileReview, WorkerWorkspace } from "./WorkerWorkspace";
import {
  EmployerApplicationMessages,
  EmployerApplications,
  EmployerCreatePosting,
  EmployerDashboard,
  EmployerDepartments,
  EmployerLanding,
  EmployerPostings,
} from "./EmployerWorkspace";

function ReviewAccess({
  role,
  children,
}: {
  role: "WORKER" | "EMPLOYER" | "ADMIN";
  children: ReactNode;
}) {
  const { user, hydrate } = useAuth();
  const location = useLocation();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let current = true;
    void hydrate().finally(() => {
      if (current) setReady(true);
    });
    return () => {
      current = false;
    };
  }, [hydrate]);

  if (!ready)
    return (
      <p className="review-wrap py-8" role="status">
        Đang kiểm tra phiên đăng nhập…
      </p>
    );
  const entry =
    role === "ADMIN"
      ? "/admin/login"
      : role === "EMPLOYER"
        ? "/employers/login"
        : "/login";
  if (!user)
    return (
      <Navigate
        replace
        to={
          entry +
          "?" +
          new URLSearchParams({
            next: location.pathname + location.search + location.hash,
          })
        }
      />
    );
  const allowed =
    role === "ADMIN"
      ? user.isSystemAdmin
      : user.profileTypes.includes(role) && !user.isSystemAdmin;
  if (!allowed)
    return (
      <main className="review-wrap py-8">
        <div className="review-panel">
          <h1 className="review-subtitle">
            Tài khoản không có quyền tại cổng này
          </h1>
          <Link className="review-secondary mt-4" to={entry}>
            Đăng nhập bằng tài khoản khác
          </Link>
        </div>
      </main>
    );
  return children;
}

export function ReviewRoutes() {
  return (
    <Routes>
      <Route element={<ReviewLayout />}>
        <Route index element={<WorkerJobs />} />
        <Route path="/jobs/casual" element={<WorkerJobs />} />
        <Route path="/jobs/casual/:postingId" element={<WorkerJobDetail />} />
        <Route
          path="/login"
          element={<AccountAccessPage key="worker-login" audience="worker" />}
        />
        <Route
          path="/register"
          element={
            <AccountAccessPage
              key="worker-register"
              audience="worker"
              registering
            />
          }
        />
        <Route
          path="/applications/:applicationId?"
          element={
            <ReviewAccess role="WORKER">
              <WorkerWorkspace key="applications" tab="applications" />
            </ReviewAccess>
          }
        />
        <Route
          path="/worker/schedule"
          element={
            <ReviewAccess role="WORKER">
              <WorkerWorkspace key="schedule" tab="schedule" />
            </ReviewAccess>
          }
        />
        <Route
          path="/worker/messages/:applicationId?"
          element={
            <ReviewAccess role="WORKER">
              <WorkerWorkspace key="messages" tab="messages" />
            </ReviewAccess>
          }
        />
        <Route
          path="/profile/worker"
          element={
            <ReviewAccess role="WORKER">
              <WorkerProfileReview />
            </ReviewAccess>
          }
        />
        <Route path="/employers" element={<EmployerLanding />} />
        <Route
          path="/employers/login"
          element={
            <AccountAccessPage key="employer-login" audience="employer" />
          }
        />
        <Route
          path="/employers/register"
          element={
            <AccountAccessPage
              key="employer-register"
              audience="employer"
              registering
            />
          }
        />
        <Route
          path="/employer/dashboard"
          element={
            <ReviewAccess role="EMPLOYER">
              <EmployerDashboard />
            </ReviewAccess>
          }
        />
        <Route
          path="/employer/job-postings"
          element={
            <ReviewAccess role="EMPLOYER">
              <EmployerPostings />
            </ReviewAccess>
          }
        />
        <Route
          path="/employer/job-postings/new"
          element={
            <ReviewAccess role="EMPLOYER">
              <EmployerCreatePosting />
            </ReviewAccess>
          }
        />
        <Route
          path="/employer/applications"
          element={
            <ReviewAccess role="EMPLOYER">
              <EmployerApplications />
            </ReviewAccess>
          }
        />
        <Route
          path="/employer/messages/:applicationId"
          element={
            <ReviewAccess role="EMPLOYER">
              <EmployerApplicationMessages />
            </ReviewAccess>
          }
        />
        <Route
          path="/employer/departments/:departmentId?"
          element={
            <ReviewAccess role="EMPLOYER">
              <EmployerDepartments />
            </ReviewAccess>
          }
        />
        <Route
          path="/admin/login"
          element={<AccountAccessPage key="admin-login" audience="admin" />}
        />
        <Route
          path="/admin"
          element={
            <ReviewAccess role="ADMIN">
              <main className="review-wrap py-8">
                <h1 className="review-title mb-6">Quản trị hệ thống</h1>
                <p className="review-panel">
                  Bạn đã đăng nhập bằng tài khoản quản trị.
                </p>
              </main>
            </ReviewAccess>
          }
        />
        <Route
          path="*"
          element={
            <main className="review-wrap py-8">
              <div className="review-panel">
                <h1 className="review-subtitle">Không tìm thấy trang</h1>
                <Link className="review-secondary mt-4" to="/">
                  Về trang tìm việc
                </Link>
              </div>
            </main>
          }
        />
      </Route>
    </Routes>
  );
}
