import {
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  ClipboardList,
  MessageSquare,
  MoveUpRight,
} from "lucide-react";

export function ShiftVisual({ employer = false }: { employer?: boolean }) {
  return (
    <div
      className="hero-visual"
      role="img"
      aria-label={
        employer
          ? "Minh họa quy trình đăng ca, trao đổi và xác nhận người làm"
          : "Minh họa lịch làm việc linh hoạt với các ca sáng, chiều và tối"
      }
    >
      <div className="visual-topline">
        <span>{employer ? "KHÔNG GIAN TUYỂN DỤNG" : "MỘT TUẦN LINH HOẠT"}</span>
        <ArrowUpRight size={16} />
      </div>
      <h2 className="visual-heading">
        {employer
          ? "Mỗi ca làm, một kế hoạch rõ ràng."
          : "Thời gian của bạn. Lựa chọn của bạn."}
      </h2>
      <p className="visual-description">
        {employer
          ? "Từ nhu cầu tuyển đến người nhận ca."
          : "Sắp xếp công việc vừa với nhịp sống."}
      </p>
      {employer ? (
        <div className="visual-window employer-workflow">
          {[
            {
              Icon: ClipboardList,
              title: "Đăng ca cần tuyển",
              text: "Vị trí · Thời gian · Số lượng",
              label: "01",
            },
            {
              Icon: MessageSquare,
              title: "Trao đổi với ứng viên",
              text: "Đơn ứng tuyển và tin nhắn cùng một chỗ",
              label: "02",
            },
            {
              Icon: BriefcaseBusiness,
              title: "Xác nhận người nhận ca",
              text: "Rõ người, rõ ca, rõ mức lương",
              label: "03",
            },
          ].map(({ Icon, title, text, label }, index) => (
            <div className="employer-workflow-row" key={label}>
              <span
                className={`workflow-step-icon ${index === 0 ? "workflow-step-icon-active" : ""}`}
              >
                <Icon size={17} />
              </span>
              <div>
                <h4>{title}</h4>
                <p>{text}</p>
              </div>
              <span>{index === 2 ? <Check size={15} /> : label}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="visual-window">
          <div className="schedule-days">
            {["Ca làm", "T.2", "T.3", "T.4", "T.5", "T.6"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          {[
            { label: "Sáng", filled: [0, 2], dark: false },
            { label: "Chiều", filled: [1, 4], dark: false },
            { label: "Tối", filled: [3], dark: true },
          ].map((row) => (
            <div key={row.label} className="schedule-row">
              <span>{row.label}</span>
              {Array.from({ length: 5 }, (_, day) => (
                <span key={day}>
                  <span
                    className={`schedule-cell flex h-[31px] w-full items-center justify-center ${row.filled.includes(day) ? (row.dark ? "schedule-cell-dark" : "schedule-cell-selected") : ""}`}
                  >
                    {row.filled.includes(day) ? <Check size={13} /> : ""}
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="visual-footer">
        <span />
        {employer
          ? "Một quy trình thống nhất, dễ theo dõi."
          : "Chọn ca phù hợp, dành thời gian cho điều quan trọng."}
        <MoveUpRight size={12} className="ml-auto" />
      </div>
    </div>
  );
}
