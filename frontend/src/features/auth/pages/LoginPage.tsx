import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { useAuth } from "../hooks/useAuth";
import { accountHomePath, loginPath, safeReturnPath } from "../lib/navigation";
import { ShiftVisual } from "@/features/home/components/ShiftVisual";
import { EmployerGuidelines } from "@/features/onboarding/components/EmployerGuidelines";
import { PasswordAccessForm } from "../components/PasswordAccessForm";

export function LoginPage({
  registering = false,
  employer: employerPortal = false,
}: {
  registering?: boolean;
  employer?: boolean;
}) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithGoogle, logout, user, isAuthenticated } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const employer = employerPortal || params.get("role") === "employer";
  const role = employer ? "EMPLOYER" : "WORKER";
  const next = params.get("next");
  const differentRole = Boolean(
    isAuthenticated &&
    user &&
    (user.isSystemAdmin ||
      (user.profileTypes.length > 0 && !user.profileTypes.includes(role))),
  );
  if (isAuthenticated && user?.profileTypes.includes(role) && !differentRole)
    return <Navigate to={safeReturnPath(next, user)} replace />;
  const login = async (idToken: string) => {
    setError(null);
    try {
      const account = await loginWithGoogle(idToken, role);
      navigate(safeReturnPath(next, account), { replace: true });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Chưa thể đăng nhập. Vui lòng thử lại.",
      );
    }
  };
  return (
    <main className="auth-shell">
      <div className="auth-main">
        <Link
          to={employer ? "/employers" : "/"}
          className="inline-flex items-center gap-2 text-xs text-[#8b8c81]"
        >
          <ArrowLeft size={14} />
          Quay lại trang chủ
        </Link>
        <h1>
          {registering ? (
            "Tạo tài khoản"
          ) : employer ? (
            <>
              Chào bạn,
              <br />
              nhà tuyển dụng.
            </>
          ) : (
            <>
              Chào bạn,
              <br />
              một khởi đầu mới.
            </>
          )}
        </h1>
        <p className="auth-main-description">
          {registering
            ? employer
              ? "Tạo tài khoản nhà tuyển dụng."
              : "Tạo tài khoản người lao động."
            : employer
              ? "Đăng nhập để tạo không gian tuyển dụng, đăng ca và kết nối với người lao động phù hợp."
              : "Đăng nhập để tạo hồ sơ, chọn ca phù hợp và theo dõi công việc của bạn."}
        </p>
        {employer && (
          <div className="mt-5">
            <EmployerGuidelines />
          </div>
        )}
        {differentRole && user ? (
          <div className="rounded-lg border border-[#e5d7ad] bg-[#faf4e3] p-5">
            <p className="text-sm font-semibold">
              Bạn đang sử dụng tài khoản{" "}
              {user.isSystemAdmin
                ? "quản trị"
                : user.profileTypes.includes("EMPLOYER")
                  ? "nhà tuyển dụng"
                  : "người lao động"}
              .
            </p>
            <p className="mt-2 text-xs leading-6 text-[#7b735c]">
              Đổi tài khoản để tiếp tục với vai trò{" "}
              {employer ? "nhà tuyển dụng" : "người lao động"}.
            </p>
            <button
              type="button"
              className="site-button site-button-dark mt-4 w-full"
              onClick={() => {
                void logout();
              }}
            >
              Đổi tài khoản
            </button>
            <Link
              to={accountHomePath(user)}
              className="mt-4 block text-center text-xs font-semibold"
            >
              Về không gian của tôi
            </Link>
          </div>
        ) : (
          <div className="mt-5">
            <PasswordAccessForm
              key={role + String(registering)}
              profileType={role}
              registering={registering}
              onSuccess={(account) =>
                navigate(safeReturnPath(next, account), { replace: true })
              }
            />
            {!registering && import.meta.env.VITE_GOOGLE_CLIENT_ID && (
              <div className="mt-4">
                <GoogleSignInButton onSuccess={login} width={300} />
              </div>
            )}
            <p className="auth-other-role">
              {registering ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
              <Link to={loginPath(role, next ?? undefined, !registering)}>
                {registering ? "Đăng nhập" : "Đăng ký"}
              </Link>
            </p>
          </div>
        )}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex items-center gap-2 text-[11px] text-[#929286]">
          <ShieldCheck size={15} />
          Bạn chủ động bổ sung hồ sơ sau khi đăng nhập.
        </div>
      </div>
      <aside className="auth-visual-side">
        <div className="auth-visual-inner">
          <ShiftVisual employer={employer} />
          <h2>
            {employer ? (
              <>
                Một ca đủ người.
                <br />
                Một ngày <span className="home-highlight">thuận lợi.</span>
              </>
            ) : (
              <>
                Làm điều phù hợp.
                <br />
                Giữ nhịp sống <span className="home-highlight">của bạn.</span>
              </>
            )}
          </h2>
          <p>
            {employer
              ? "Rõ nhu cầu. Gọn quy trình. Chủ động cùng đội ngũ của bạn."
              : "Từ thời gian rảnh đến cơ hội mới, WorkShift đồng hành cùng lựa chọn của bạn."}
          </p>
          <div className="mt-5 flex items-center gap-2 text-xs text-[#8c8978]">
            <Check size={13} />
            {employer
              ? "Tập trung tuyển dụng, trong một không gian."
              : "Công việc linh hoạt, thông tin rõ ràng."}
          </div>
        </div>
      </aside>
    </main>
  );
}
