import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { OnboardingSetupHeader } from "@/features/onboarding/components/OnboardingSetupHeader";
interface ProfileLayoutProps {
  children: ReactNode;
  title: string;
  backTo?: string;
  actions?: ReactNode;
}
export function ProfileLayout({
  children,
  title,
  backTo = "/",
  actions,
}: ProfileLayoutProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="onboarding-shell">
      <OnboardingSetupHeader
        rightSlot={
          <div className="flex items-center gap-4">
            <Link to={backTo} className="font-semibold text-[#0a4b3e]">
              Quay lại
            </Link>
            {actions ?? (
              <button
                className="rounded-xl border border-[#e6e1d2] bg-white px-3 py-2 font-semibold"
                type="button"
                onClick={async () => {
                  await logout();
                  navigate("/");
                }}
              >
                Đăng xuất
              </button>
            )}
          </div>
        }
      />
      <main aria-label={title} className="onboarding-main flex-1 pb-10 pt-8">
        {children}
      </main>
    </div>
  );
}
