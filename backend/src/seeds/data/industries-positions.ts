/**
 * Ngành nghề & vị trí mẫu cho nền tảng việc làm ca (WorkShift).
 * Dùng khi seed MongoDB — không phụ thuộc API bên ngoài.
 */
export type IndustrySeed = {
  code: string;
  name: string;
  positions: { code: string; name: string }[];
};

export const INDUSTRIES_AND_POSITIONS: IndustrySeed[] = [
  {
    code: "fnb",
    name: "Ăn uống & Phục vụ",
    positions: [
      { code: "kitchen", name: "Bếp" },
      { code: "waiter", name: "Phục vụ" },
      { code: "barista", name: "Pha chế" },
      { code: "cashier", name: "Thu ngân" },
      { code: "kitchen-helper", name: "Phụ bếp" },
    ],
  },
  {
    code: "retail",
    name: "Bán lẻ & Siêu thị",
    positions: [
      { code: "sales-staff", name: "Nhân viên bán hàng" },
      { code: "cashier-retail", name: "Thu ngân siêu thị" },
      { code: "stock-clerk", name: "Nhân viên kho" },
    ],
  },
  {
    code: "logistics",
    name: "Giao nhận & Logistics",
    positions: [
      { code: "shipper", name: "Giao hàng" },
      { code: "warehouse-packer", name: "Đóng gói kho" },
      { code: "loader", name: "Bốc xếp" },
    ],
  },
  {
    code: "hospitality",
    name: "Khách sạn & Du lịch",
    positions: [
      { code: "housekeeping", name: "Buồng phòng" },
      { code: "bellboy", name: "Hành lý" },
      { code: "banquet-staff", name: "Phục vụ tiệc" },
    ],
  },
  {
    code: "events",
    name: "Sự kiện & Giải trí",
    positions: [
      { code: "event-staff", name: "Nhân viên sự kiện" },
      { code: "ticket-checker", name: "Soát vé" },
    ],
  },
  {
    code: "office",
    name: "Văn phòng & Hành chính",
    positions: [
      { code: "receptionist", name: "Lễ tân" },
      { code: "data-entry", name: "Nhập liệu" },
      { code: "office-helper", name: "Hỗ trợ hành chính" },
    ],
  },
  {
    code: "other",
    name: "Khác",
    positions: [
      { code: "cleaner", name: "Tạp vụ" },
      { code: "security", name: "Bảo vệ" },
      { code: "general-labor", name: "Lao động phổ thông" },
    ],
  },
];
