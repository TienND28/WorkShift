import { Outlet } from "react-router-dom";
import { Link } from "react-router-dom";

export function HomeFeedLayout() {
  return (
    <main className="site-container pb-16 pt-9">
      <Link to="/" className="text-xs text-neutral-500 hover:text-neutral-900">
        Trang chủ / Việc làm theo ca
      </Link>
      <div className="home-section-heading mt-7">
        <div>
          <p className="site-eyebrow mb-3">Tìm công việc của bạn</p>
          <h1 className="text-3xl font-bold tracking-tight">
            Ca phù hợp, khởi đầu mới.
          </h1>
          <p>Chọn công việc vừa với thời gian và mong muốn của bạn.</p>
        </div>
      </div>
      <Outlet />
    </main>
  );
}
