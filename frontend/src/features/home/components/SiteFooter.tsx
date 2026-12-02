import { Link, useLocation } from "react-router-dom";
import { WorkShiftLogo } from "@/components/brand/WorkShiftLogo";
import { loginPath } from "@/features/auth/lib/navigation";
export function SiteFooter({ audience = "worker" }: { audience?: "worker" | "employer" }) {
  const { pathname, search, hash } = useLocation();
  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="site-footer-content">
          <div>
            <Link to="/" aria-label="Trang chủ WorkShift">
              <WorkShiftLogo size="sm" />
            </Link>
            <p>Kết nối công việc. Chủ động thời gian.</p>
          </div>
          <nav className="site-footer-links" aria-label="Liên kết cuối trang">
            <Link to="/jobs/casual">Tìm việc theo ca</Link>
            <Link to="/employers">Dành cho doanh nghiệp</Link>
            <Link to={loginPath(audience === "employer" ? "EMPLOYER" : "WORKER", pathname + search + hash)}>Đăng nhập</Link>
          </nav>
        </div>
        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} WorkShift.</span>
          <span>Một khởi đầu tốt, từ một ca làm phù hợp.</span>
        </div>
      </div>
    </footer>
  );
}
