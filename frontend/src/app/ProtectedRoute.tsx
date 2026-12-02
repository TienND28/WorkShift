import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  accountHomePath,
  loginPath,
  requiredProfileForPath,
} from "@/features/auth/lib/navigation";
import { needsOnboarding, onboardingHomePath } from "@/lib/onboarding";
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { hydrate, isAuthenticated, user } = useAuth();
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
  const required = requiredProfileForPath(location.pathname);
  if (!ready)
    return (
      <div
        className="flex min-h-dvh items-center justify-center bg-white"
        role="status"
      >
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-neutral-200 border-t-[#b7942b]" />
        <span className="sr-only">Đang kiểm tra phiên đăng nhập</span>
      </div>
    );
  if (!isAuthenticated || !user)
    return (
      <Navigate
        to={loginPath(
          required ?? "WORKER",
          `${location.pathname}${location.search}${location.hash}`,
        )}
        replace
      />
    );
  if (!user.isSystemAdmin && user.profileTypes.length === 0)
    return (
      <Navigate
        to={loginPath(
          required ?? "WORKER",
          location.pathname + location.search + location.hash,
        )}
        replace
      />
    );
  if (
    required &&
    user.profileTypes.length &&
    !user.profileTypes.includes(required)
  )
    return (
      <main className="flex min-h-dvh items-center justify-center bg-white p-6">
        <div className="max-w-sm text-center">
          <h1 className="text-xl font-bold">
            Đây là không gian dành cho{" "}
            {required === "EMPLOYER" ? "nhà tuyển dụng" : "người lao động"}.
          </h1>
          <p className="mt-3 text-sm leading-7 text-neutral-500">
            Tài khoản hiện tại của bạn sử dụng một vai trò khác.
          </p>
          <Link
            className="mt-6 inline-flex rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white"
            to={accountHomePath(user)}
          >
            Về không gian của tôi
          </Link>
        </div>
      </main>
    );
  if (!location.pathname.startsWith("/onboarding") && needsOnboarding(user))
    return <Navigate to={onboardingHomePath(user)} replace />;
  return children;
}
