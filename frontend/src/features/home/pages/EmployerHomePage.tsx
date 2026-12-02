import {
  ArrowRight,
  CalendarRange,
  Check,
  ClipboardCheck,
  Layers3,
  MessageSquareText,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { accountHomePath, loginPath } from "@/features/auth/lib/navigation";
import { ShiftVisual } from "../components/ShiftVisual";

export function EmployerHomePage() {
  const { user } = useAuth();
  const action = user?.profileTypes.includes("EMPLOYER")
    ? user.onboarding.needsOnboarding
      ? accountHomePath(user)
      : "/employer/job-postings/new"
    : loginPath("EMPLOYER", "/employer/job-postings/new");
  return (
    <main className="employer-home">
      <section className="home-hero-band home-hero-band-employer">
        <div className="site-container home-hero">
          <div>
            <p className="site-eyebrow">Dành cho nhà tuyển dụng</p>
            <h1>
              Đủ người cho ca.
              <br />
              <span className="home-highlight">Chủ động</span> mỗi ngày.
            </h1>
            <p className="home-description">
              Tuyển nhân sự theo đúng nhu cầu, quản lý từng ca làm rõ ràng. Một
              không gian để doanh nghiệp đăng ca, trao đổi và xác nhận người
              làm.
            </p>
            <div className="home-hero-actions">
              <Link className="site-button site-button-yellow" to={action}>
                Bắt đầu tuyển dụng
                <ArrowRight size={16} />
              </Link>
              <a
                className="site-button site-button-outline"
                href="#how-it-works"
              >
                Xem cách hoạt động
              </a>
            </div>
            <p className="home-hero-note">
              <Check size={13} />
              Từ ca cần người đến người nhận ca.
            </p>
          </div>
          <ShiftVisual employer />
        </div>
      </section>
      <div className="site-container">
        <section
          className="home-value-strip"
          aria-label="Không gian tuyển dụng"
        >
          <div className="home-value-item">
            <span className="home-value-icon">
              <CalendarRange size={19} />
            </span>
            <div>
              <h3>Tuyển theo từng ca</h3>
              <p>Linh hoạt theo nhu cầu thực tế.</p>
            </div>
          </div>
          <div className="home-value-item">
            <span className="home-value-icon">
              <UsersRound size={19} />
            </span>
            <div>
              <h3>Duyệt người phù hợp</h3>
              <p>Biết rõ ứng viên chọn ca nào.</p>
            </div>
          </div>
          <div className="home-value-item">
            <span className="home-value-icon">
              <Layers3 size={19} />
            </span>
            <div>
              <h3>Quản lý tập trung</h3>
              <p>Bài đăng, ca làm và trao đổi cùng một nơi.</p>
            </div>
          </div>
        </section>
        <section
          className="home-section"
          id="solutions"
          style={{ scrollMarginTop: 105 }}
        >
          <div className="home-section-heading">
            <div>
              <p className="site-eyebrow mb-4">Gọn việc tuyển, rõ việc làm</p>
              <h2>Mỗi nhu cầu tuyển, một cách quản lý rõ ràng.</h2>
              <p>
                Tập trung vào người phù hợp. WorkShift giúp bạn theo dõi phần
                còn lại.
              </p>
            </div>
          </div>
          <div className="employer-feature-grid">
            {[
              {
                Icon: CalendarRange,
                title: "Thiết lập ca theo nhu cầu",
                text: "Tạo vị trí, lịch làm và số lượng cần tuyển. Điều chỉnh từng ca khi kế hoạch thay đổi.",
              },
              {
                Icon: ClipboardCheck,
                title: "Duyệt đơn có ngữ cảnh",
                text: "Xem các ca ứng viên đã chọn, cân nhắc và xác nhận ngay trong quy trình tuyển dụng.",
              },
              {
                Icon: MessageSquareText,
                title: "Trao đổi ngay trong đơn",
                text: "Làm rõ yêu cầu công việc với ứng viên mà không phải tìm lại thông tin ở nhiều nơi.",
              },
              {
                Icon: Layers3,
                title: "Một không gian cho tổ chức",
                text: "Tập trung thông tin doanh nghiệp, bộ phận và thành viên phụ trách tuyển dụng.",
              },
            ].map(({ Icon, title, text }) => (
              <article className="employer-feature" key={title}>
                <span>
                  <Icon size={23} strokeWidth={1.6} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
      <section
        className="home-info-section"
        id="how-it-works"
        style={{ scrollMarginTop: 100 }}
      >
        <div className="site-container home-section home-info-grid">
          <div>
            <p className="site-eyebrow">Từ nhu cầu đến xác nhận</p>
            <h2>
              Một quy trình gọn.
              <br />
              Một đội ngũ sẵn sàng.
            </h2>
            <p>
              Dành cho doanh nghiệp cần tuyển nhân sự linh hoạt, với lịch ca và
              số lượng thay đổi theo từng ngày.
            </p>
            <Link className="site-button site-button-text mt-4" to={action}>
              Thiết lập tuyển dụng
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="home-steps">
            {[
              {
                title: "Thiết lập tổ chức của bạn",
                text: "Bổ sung thông tin doanh nghiệp và các bộ phận cần tuyển.",
              },
              {
                title: "Đăng vị trí và lịch ca",
                text: "Công khai công việc, thời gian, mức lương và số người cần cho mỗi ca.",
              },
              {
                title: "Trao đổi và xác nhận người làm",
                text: "Duyệt các đơn phù hợp, theo dõi ca đã có người nhận.",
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
            <h2>Ca làm tiếp theo, bắt đầu từ đây.</h2>
            <p>
              Tạo không gian tuyển dụng và chuẩn bị bài đăng đầu tiên của bạn.
            </p>
          </div>
          <Link className="site-button site-button-yellow" to={action}>
            Bắt đầu cùng WorkShift
            <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </main>
  );
}
