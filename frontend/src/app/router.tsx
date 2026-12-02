import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/app/ProtectedRoute";
import { OnboardingRoute } from "@/app/OnboardingRoute";

import { AdminRoute } from "@/app/AdminRoute";
import { PublicLayout } from "@/features/home/components/PublicLayout";
import { AuthPromptProvider } from "@/features/auth/context/AuthPromptContext";
import { HomeFeedLayout } from "@/features/home/components/HomeFeedLayout";
import { AccountAccessPage } from "@/features/auth/pages/AccountAccessPage";

const HomePage = lazy(() =>
  import("@/features/home/pages/HomePage").then((m) => ({
    default: m.HomePage,
  })),
);
const LongTermJobsPage = lazy(() =>
  import("@/features/home/pages/LongTermJobsPage").then((m) => ({
    default: m.LongTermJobsPage,
  })),
);
const WorkerPersonalPage = lazy(() =>
  import("@/features/onboarding/pages/worker/WorkerPersonalPage").then((m) => ({
    default: m.WorkerPersonalPage,
  })),
);
const WorkerPositionsPage = lazy(() =>
  import("@/features/onboarding/pages/worker/WorkerPositionsPage").then(
    (m) => ({
      default: m.WorkerPositionsPage,
    }),
  ),
);
const WorkerLocationsPage = lazy(() =>
  import("@/features/onboarding/pages/worker/WorkerLocationsPage").then(
    (m) => ({
      default: m.WorkerLocationsPage,
    }),
  ),
);
const WorkerAvailabilityPage = lazy(() =>
  import("@/features/onboarding/pages/worker/WorkerAvailabilityPage").then(
    (m) => ({
      default: m.WorkerAvailabilityPage,
    }),
  ),
);
const EmployerSetupPage = lazy(() =>
  import("@/features/onboarding/pages/employer/EmployerSetupPage").then(
    (m) => ({
      default: m.EmployerSetupPage,
    }),
  ),
);
const EmployerDashboardPage = lazy(() =>
  import("@/features/employer/pages/EmployerDashboardPage").then((m) => ({
    default: m.EmployerDashboardPage,
  })),
);
const JobPostingCreatePage = lazy(() =>
  import("@/features/employer/pages/JobPostingCreatePage").then((m) => ({
    default: m.JobPostingCreatePage,
  })),
);
const EmployerJobPostingsPage = lazy(() =>
  import("@/features/employer/pages/EmployerJobPostingsPage").then((m) => ({
    default: m.EmployerJobPostingsPage,
  })),
);
const EmployerJobPostingManagePage = lazy(() =>
  import("@/features/employer/pages/EmployerJobPostingManagePage").then(
    (m) => ({
      default: m.EmployerJobPostingManagePage,
    }),
  ),
);
const EmployerProfilePage = lazy(() =>
  import("@/features/profile/pages/employer/EmployerProfilePage").then((m) => ({
    default: m.EmployerProfilePage,
  })),
);
const ProfileHubPage = lazy(() =>
  import("@/features/profile/pages/ProfileHubPage").then((m) => ({
    default: m.ProfileHubPage,
  })),
);
const WorkerProfilePage = lazy(() =>
  import("@/features/profile/pages/worker/WorkerProfilePage").then((m) => ({
    default: m.WorkerProfilePage,
  })),
);
const WorkerProfileEditPage = lazy(() =>
  import("@/features/profile/pages/worker/WorkerProfileEditPage").then((m) => ({
    default: m.WorkerProfileEditPage,
  })),
);
const OrganizationEditPage = lazy(() =>
  import("@/features/profile/pages/organization/OrganizationEditPage").then(
    (m) => ({ default: m.OrganizationEditPage }),
  ),
);
const OrganizationProfilePage = lazy(() =>
  import("@/features/profile/pages/organization/OrganizationProfilePage").then(
    (m) => ({ default: m.OrganizationProfilePage }),
  ),
);
const OrganizationPositionsPage = lazy(() =>
  import("@/features/profile/pages/organization/OrganizationPositionsPage").then(
    (m) => ({ default: m.OrganizationPositionsPage }),
  ),
);
const AdminDashboardPage = lazy(() =>
  import("@/features/admin/pages/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const IndustriesPage = lazy(() =>
  import("@/features/admin/pages/IndustriesPage").then((m) => ({
    default: m.IndustriesPage,
  })),
);
const PositionsPage = lazy(() =>
  import("@/features/admin/pages/PositionsPage").then((m) => ({
    default: m.PositionsPage,
  })),
);
const JobDetailPage = lazy(() =>
  import("@/features/home/pages/JobDetailPage").then((m) => ({
    default: m.JobDetailPage,
  })),
);
const AppliedJobsPage = lazy(() =>
  import("@/features/applications/pages/AppliedJobsPage").then((m) => ({
    default: m.AppliedJobsPage,
  })),
);
const WorkerSchedulePage = lazy(() =>
  import("@/features/applications/pages/WorkerSchedulePage").then((m) => ({
    default: m.WorkerSchedulePage,
  })),
);

const WorkerHomePage = lazy(() =>
  import("@/features/home/pages/WorkerHomePage").then((m) => ({
    default: m.WorkerHomePage,
  })),
);
const EmployerHomePage = lazy(() =>
  import("@/features/home/pages/EmployerHomePage").then((m) => ({
    default: m.EmployerHomePage,
  })),
);
const LoginPage = lazy(() =>
  import("@/features/auth/pages/LoginPage").then((m) => ({
    default: m.LoginPage,
  })),
);
const ReviewRoutes = lazy(() =>
  import("@/features/review/ReviewRoutes").then((m) => ({
    default: m.ReviewRoutes,
  })),
);
function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-white">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-200 border-t-blue-600" />
    </div>
  );
}

export function AppRouter() {
  if (import.meta.env.VITE_WORKSHIFT_REVIEW_UI === "true")
    return (
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <ReviewRoutes />
        </Suspense>
      </BrowserRouter>
    );

  return (
    <BrowserRouter>
      <AuthPromptProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<WorkerHomePage />} />
              <Route path="/employers" element={<EmployerHomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<LoginPage registering />} />
              <Route path="/employers/login" element={<LoginPage employer />} />
              <Route
                path="/employers/register"
                element={<LoginPage employer registering />}
              />
              <Route
                path="/admin/login"
                element={<AccountAccessPage audience="admin" />}
              />
              <Route
                path="/jobs/casual/:postingId"
                element={<JobDetailPage />}
              />
              <Route
                path="/applications"
                element={
                  <ProtectedRoute>
                    <AppliedJobsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/worker/schedule"
                element={
                  <ProtectedRoute>
                    <WorkerSchedulePage />
                  </ProtectedRoute>
                }
              />

              <Route path="/jobs" element={<HomeFeedLayout />}>
                <Route index element={<Navigate to="/jobs/casual" replace />} />
                <Route path="casual" element={<HomePage />} />
                <Route path="long-term" element={<LongTermJobsPage />} />
              </Route>
            </Route>

            <Route
              path="/onboarding"
              element={<Navigate to="/login" replace />}
            />
            <Route
              path="/onboarding/worker/personal"
              element={
                <ProtectedRoute>
                  <OnboardingRoute>
                    <WorkerPersonalPage />
                  </OnboardingRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/onboarding/worker/positions"
              element={
                <ProtectedRoute>
                  <OnboardingRoute>
                    <WorkerPositionsPage />
                  </OnboardingRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/onboarding/worker/locations"
              element={
                <ProtectedRoute>
                  <OnboardingRoute>
                    <WorkerLocationsPage />
                  </OnboardingRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/onboarding/worker/availability"
              element={
                <ProtectedRoute>
                  <OnboardingRoute>
                    <WorkerAvailabilityPage />
                  </OnboardingRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/onboarding/employer/setup"
              element={
                <ProtectedRoute>
                  <OnboardingRoute>
                    <EmployerSetupPage />
                  </OnboardingRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/onboarding/employer/scale"
              element={<Navigate to="/onboarding/employer/setup" replace />}
            />
            <Route
              path="/onboarding/employer/organization"
              element={<Navigate to="/onboarding/employer/setup" replace />}
            />

            <Route
              path="/employer/dashboard"
              element={
                <ProtectedRoute>
                  <EmployerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employer/job-postings/new"
              element={
                <ProtectedRoute>
                  <JobPostingCreatePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employer/job-postings"
              element={
                <ProtectedRoute>
                  <EmployerJobPostingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employer/job-postings/:postingId"
              element={
                <ProtectedRoute>
                  <EmployerJobPostingManagePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfileHubPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/worker"
              element={
                <ProtectedRoute>
                  <WorkerProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/worker/edit"
              element={
                <ProtectedRoute>
                  <WorkerProfileEditPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/employer"
              element={
                <ProtectedRoute>
                  <EmployerProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/employer/edit"
              element={
                <ProtectedRoute>
                  <EmployerProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/organization"
              element={
                <ProtectedRoute>
                  <OrganizationProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/organization/positions"
              element={
                <ProtectedRoute>
                  <OrganizationPositionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/organization/:organizationId/edit"
              element={
                <ProtectedRoute>
                  <OrganizationEditPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/industries"
              element={
                <AdminRoute>
                  <IndustriesPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/positions"
              element={
                <AdminRoute>
                  <PositionsPage />
                </AdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthPromptProvider>
    </BrowserRouter>
  );
}
