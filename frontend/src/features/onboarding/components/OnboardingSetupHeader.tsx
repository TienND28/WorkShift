import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { SiteHeader } from "@/features/home/components/SiteHeader";
import "@/features/home/home.css";
export function OnboardingSetupHeader({
  step,
  total,
  rightSlot,
}: {
  step?: number;
  total?: number;
  rightSlot?: ReactNode;
}) {
  const { pathname } = useLocation();
  return (
    <div className="public-site onboarding-header">
      <SiteHeader
        audience={pathname.includes("employer") ? "employer" : "worker"}
      />
      {(step || rightSlot) && (
        <div className="site-container flex items-center justify-between gap-4 pb-3 text-xs text-slate-500">
          <span>
            {step && total
              ? "Thiết lập hồ sơ · Bước " + step + " / " + total
              : "Không gian của bạn"}
          </span>
          {rightSlot}
        </div>
      )}
    </div>
  );
}
