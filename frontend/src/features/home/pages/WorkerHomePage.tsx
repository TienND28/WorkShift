import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  MessageCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ShiftVisual } from "../components/ShiftVisual";
import { HomeSearch } from "../components/HomeSearch";
import { HomeJobPreview } from "../components/HomeJobPreview";

export function WorkerHomePage() {
  return (
    <main className="worker-home">
      <section className="home-hero-band home-hero-band-worker">
        <div className="site-container home-hero">
          <div>
            <p className="site-eyebrow">Dành cho người lao động</p>
            <h1>
              Một ca làm tốt.
              <br />
              Một ngày <span className="home-highlight">chủ động.</span>
            </h1>
            <p className="home-description">
              Việc làm theo ca, vừa với thời gian của bạn. Tìm ca phù hợp, trao
              đổi trực tiếp và bắt đầu công việc mới cùng WorkShift.
            </p>
            <HomeSearch />
            <p className="home-hero-note">
              <Check size={13} />
              Chủ động chọn ca. Rõ ràng công việc.
            </p>
          </div>
          <ShiftVisual />
        </div>
      </section>
      <div className="site-container">
        <section className="home-value-strip" aria-label="Lợi ích khi tìm việc">
          {[
            {
              Icon: Clock3,
              title: "Linh hoạt theo lịch của bạn",
              text: "Chọn công việc vừa với thời gian rảnh.",
            },
            {
              Icon: MessageCircle,
              title: "Trao đổi trực tiếp",
              text: "Hiểu rõ công việc trước khi nhận ca.",
            },
            {
              Icon: CalendarDays,
              title: "Mọi ca làm, cùng một chỗ",
              text: "Theo dõi đơn ứng tuyển và lịch đã xác nhận.",
            },
          ].map(({ Icon, title, text }) => (
            <div className="home-value-item" key={title}>
              <span className="home-value-icon">
                <Icon size={19} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </section>
        <HomeJobPreview />
      </div>
      <section
        className="home-info-section"
        id="how-it-works"
        style={{ scrollMarginTop: 100 }}
      >
        <div className="site-container home-section home-info-grid">
          <div>
            <p className="site-eyebrow">Bắt đầu thật đơn giản</p>
            <h2>
              Công việc phù hợp,
              <br />
              từ những lựa chọn rõ ràng.
            </h2>
            <p>
              Không cần tìm kiếm giữa những thông tin rời rạc. WorkShift giúp
              bạn đi từ tìm ca đến xác nhận công việc trong một luồng liền mạch.
            </p>
            <Link
              to="/login?next=%2F"
              className="site-button site-button-text mt-4"
            >
              Tạo hồ sơ của bạn
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="home-steps">
            {[
              {
                title: "Cho WorkShift biết bạn muốn làm gì",
                text: "Chọn vị trí, khu vực và thời gian có thể làm việc.",
              },
              {
                title: "Tìm ca và gửi đơn ứng tuyển",
                text: "Xem rõ thời gian, mức lương và yêu cầu trước khi chọn ca.",
              },
              {
                title: "Trao đổi, xác nhận và sẵn sàng",
                text: "Nhận phản hồi từ doanh nghiệp, theo dõi ca đã được chấp nhận.",
              },
            ].map((step, index) => (
              <div className="home-step" key={step.title}>
                <span className="home-step-number">0{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="site-container">
        <section className="home-audience-banner">
          <div>
            <h2>Bạn đang tìm người cho ca làm tiếp theo?</h2>
            <p>Khám phá không gian tuyển dụng dành riêng cho doanh nghiệp.</p>
          </div>
          <Link to="/employers" className="site-button site-button-outline">
            Dành cho nhà tuyển dụng
            <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </main>
  );
}
