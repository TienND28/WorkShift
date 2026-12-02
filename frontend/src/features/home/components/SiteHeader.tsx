import { ArrowUpRight, Menu, X, UserRound } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { WorkShiftLogo } from "@/components/brand/WorkShiftLogo";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { accountHomePath, loginPath } from "@/features/auth/lib/navigation";

export function SiteHeader({
  audience = "worker",
}: {
  audience?: "worker" | "employer";
}) {
  const { user, isAuthenticated } = useAuth();
  const { pathname, search, hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const employer = audience === "employer";
  const matchesAudience = user?.isSystemAdmin || user?.profileTypes.includes(employer ? "EMPLOYER" : "WORKER");
  const home = employer ? "/employers" : "/";
  const links = employer
    ? [
        { to: "/employers#solutions", text: "Giải pháp tuyển dụng" },
        { to: "/employers#how-it-works", text: "Cách hoạt động" },
      ]
    : [
        { to: "/jobs/casual", text: "Tìm việc làm" },
        ...(user?.profileTypes.includes("WORKER")
          ? [
              { to: "/applications", text: "Việc đã ứng tuyển" },
              { to: "/worker/schedule", text: "Lịch làm việc" },
            ]
          : [{ to: "/#how-it-works", text: "Cách hoạt động" }]),
      ];
  const destination = user && matchesAudience
    ? user.profileTypes.includes("WORKER")
      ? "/profile/worker"
      : accountHomePath(user)
    : loginPath(employer ? "EMPLOYER" : "WORKER", pathname + search + hash);
  return (
    <header className={`site-header ${employer ? "site-header-employer" : ""}`}>
      <div className="site-container site-header-inner">
        <Link to={home} aria-label="WorkShift – Trang chủ">
          <WorkShiftLogo size="sm" />
        </Link>
        <nav className="site-nav" aria-label="Điều hướng chính">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              aria-current={pathname === link.to ? "page" : undefined}
            >
              {link.text}
            </Link>
          ))}
        </nav>
        <div className="site-header-actions">
          <Link
            className="site-audience-link"
            to={employer ? "/" : "/employers"}
          >
            {employer ? "Người tìm việc" : "Nhà tuyển dụng"}
            <ArrowUpRight size={14} />
          </Link>
          {isAuthenticated && user && matchesAudience ? (
            <Link className="site-button site-button-dark" to={destination}>
              <UserRound size={15} />
              <span>
                {employer && user.profileTypes.includes("EMPLOYER")
                  ? "Trang quản lý"
                  : "Tài khoản"}
              </span>
            </Link>
          ) : (
            <>
              <Link to={destination} className="hidden sm:block">
                Đăng nhập
              </Link>
              <Link to={employer ? loginPath("EMPLOYER", "/employer/job-postings/new") : destination} className="site-button site-button-dark">
                {employer ? "Đăng tuyển" : "Bắt đầu ngay"}
                <ArrowUpRight size={14} />
              </Link>
            </>
          )}
          <button
            type="button"
            className="site-mobile-toggle"
            aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav
          className="site-container site-mobile-menu"
          aria-label="Điều hướng di động"
        >
          {links.map((link) => (
            <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)}>
              {link.text}
            </Link>
          ))}
          <Link
            to={employer ? "/" : "/employers"}
            onClick={() => setMenuOpen(false)}
          >
            {employer ? "Dành cho người lao động" : "Dành cho nhà tuyển dụng"}
          </Link>
          {(!isAuthenticated || !matchesAudience) && (
            <Link to={destination} onClick={() => setMenuOpen(false)}>
              Đăng nhập / Tạo tài khoản
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
