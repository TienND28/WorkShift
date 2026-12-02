import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PasswordAccessForm } from "../components/PasswordAccessForm";
import { loginPath, safeReturnPath } from "../lib/navigation";

type Audience = "worker" | "employer" | "admin";

export function AccountAccessPage({
  audience,
  registering = false,
}: {
  audience: Audience;
  registering?: boolean;
}) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const admin = audience === "admin";
  const employer = audience === "employer";
  const profileType = admin ? "ADMIN" : employer ? "EMPLOYER" : "WORKER";
  const next = params.get("next");
  const home = admin
    ? "/admin"
    : employer
      ? "/employer/dashboard"
      : "/jobs/casual";

  return (
    <main className="mx-auto w-full max-w-md px-5 py-12 sm:py-20">
      <div className="rounded-lg border border-[#e5dfce] bg-white p-6 sm:p-8">
        <p className="mb-2 text-sm font-semibold text-stone-600">
          {admin
            ? "Cổng quản trị"
            : employer
              ? "Cổng nhà tuyển dụng"
              : "Cổng người lao động"}
        </p>
        <h1 className="mb-6 text-3xl font-bold tracking-tight text-[#242421]">
          {registering ? "Tạo tài khoản" : "Đăng nhập"}
        </h1>
        <PasswordAccessForm
          profileType={profileType}
          registering={registering}
          onSuccess={(user) =>
            navigate(admin ? home : safeReturnPath(next ?? home, user), {
              replace: true,
            })
          }
        />
        {profileType !== "ADMIN" && (
          <p className="mt-6 text-sm text-stone-600">
            {registering ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
            <Link
              className="font-semibold text-[#735917] hover:underline"
              to={loginPath(profileType, next ?? undefined, !registering)}
            >
              {registering ? "Đăng nhập" : "Đăng ký"}
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
