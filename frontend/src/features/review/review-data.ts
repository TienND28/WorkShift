export type Shift = {
  id: string;
  day: string;
  start: string;
  end: string;
  pay: number;
  openings: number;
};
export type Job = {
  id: string;
  title: string;
  company: string;
  area: string;
  address: string;
  department: string;
  description: string;
  shifts: Shift[];
  internal?: boolean;
};
export type Application = {
  id: string;
  workerId: string;
  workerName: string;
  jobId: string;
  shifts: string[];
  status: "pending" | "accepted" | "rejected" | "withdrawn";
};
export type WorkerDetails = {
  fullName: string;
  birth: string;
  residence: string;
  preferredArea: string;
};

function dateAfter(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
}

export const formatDay = (day: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(day + "T12:00:00+07:00"));
export const formatPay = (amount: number) =>
  amount.toLocaleString("vi-VN") + " đ";

function schedule(prefix: string, pay: number): Shift[] {
  return [
    {
      id: prefix + "-1",
      day: dateAfter(1),
      start: "08:00",
      end: "12:00",
      pay,
      openings: 3,
    },
    {
      id: prefix + "-2",
      day: dateAfter(1),
      start: "10:00",
      end: "15:00",
      pay: pay + 40000,
      openings: 2,
    },
    {
      id: prefix + "-3",
      day: dateAfter(1),
      start: "16:00",
      end: "21:30",
      pay: pay + 60000,
      openings: 4,
    },
    {
      id: prefix + "-4",
      day: dateAfter(2),
      start: "15:00",
      end: "20:00",
      pay: pay + 40000,
      openings: 2,
    },
    {
      id: prefix + "-5",
      day: dateAfter(3),
      start: "08:00",
      end: "12:00",
      pay,
      openings: 0,
    },
  ];
}

export const publicJobs: Job[] = [
  {
    id: "phuc-vu-su-kien",
    title: "Nhân viên phục vụ sự kiện",
    company: "Mộc Events",
    area: "TP. Hồ Chí Minh",
    address: "Phường Sài Gòn, TP. Hồ Chí Minh",
    department: "Sự kiện",
    description:
      "Chuẩn bị bàn tiệc, hướng dẫn khách và hỗ trợ phục vụ trong sự kiện. Trang phục áo sơ mi trắng và quần tối màu.",
    shifts: schedule("event", 220000),
  },
  {
    id: "ho-tro-kho",
    title: "Nhân viên hỗ trợ kho",
    company: "Mộc Events",
    area: "TP. Hồ Chí Minh",
    address: "Phường Tân Tạo, TP. Hồ Chí Minh",
    department: "Vận hành",
    description:
      "Kiểm đếm, phân loại và đóng gói dụng cụ sự kiện. Điều phối viên hướng dẫn tại chỗ.",
    shifts: schedule("stock", 240000),
  },
  {
    id: "don-tiep",
    title: "Nhân viên đón tiếp",
    company: "Mộc Events",
    area: "Đà Nẵng",
    address: "Phường Hải Châu, Đà Nẵng",
    department: "Sự kiện",
    description:
      "Kiểm tra danh sách tham dự, phát thẻ và hướng dẫn khách đến khu vực sự kiện.",
    shifts: schedule("host", 250000),
  },
];

export const departments = [
  {
    id: "su-kien",
    name: "Sự kiện",
    employees: ["Nguyễn Minh Anh", "Phạm Hải Yến"],
    recruiters: ["Trần Gia Hân"],
  },
  {
    id: "van-hanh",
    name: "Vận hành",
    employees: ["Nguyễn Minh Anh", "Lê Quốc Bảo"],
    recruiters: ["Trần Gia Hân"],
  },
];

export const internalJobs: Job[] = [
  {
    ...publicJobs[0],
    id: "dieu-phoi",
    title: "Điều phối hậu cần cuối tuần",
    shifts: schedule("internal", 280000),
    internal: true,
  },
];

export const statusLabels = {
  pending: "Chờ phản hồi",
  accepted: "Đã duyệt",
  rejected: "Từ chối",
  withdrawn: "Đã rút",
};

export function overlapping(first: Shift, second: Shift) {
  const interval = (shift: Shift) => {
    const time = (value: string) =>
      Date.parse(shift.day + "T" + value + ":00+07:00");
    const start = time(shift.start);
    const end = time(shift.end);
    return { start, end: end <= start ? end + 86400000 : end };
  };
  const a = interval(first);
  const b = interval(second);
  return a.start < b.end && b.start < a.end;
}
