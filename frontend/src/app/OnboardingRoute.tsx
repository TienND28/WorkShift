import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { needsOnboarding } from "@/lib/onboarding";
import { accountHomePath } from "@/features/auth/lib/navigation";

interface OnboardingRouteProps {
  children: ReactNode;
}

/** Chỉ cho phép truy cập khi user đang trong luồng thiết lập tài khoản */
export function OnboardingRoute({ children }: OnboardingRouteProps) {
  const { user, isAuthenticated } = useAuth();
  const { pathname } = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (
    user &&
    !needsOnboarding(user) &&
    !(
      user.profileTypes.includes("WORKER") &&
      pathname.startsWith("/onboarding/worker/")
    )
  ) {
    return <Navigate to={accountHomePath(user)} replace />;
  }

  return children;
}
