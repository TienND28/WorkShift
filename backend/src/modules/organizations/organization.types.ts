export enum VerificationStatus {
  NONE = "NONE", // Mới tạo, chưa gửi hồ sơ xác thực
  PENDING = "PENDING", // Đang chờ Admin hệ thống duyệt
  VERIFIED = "VERIFIED", // Đã được tin tưởng
  REJECTED = "REJECTED", // Hồ sơ không hợp lệ
}

export enum OrganizationLevel {
  LEVEL_0 = 0, // Unverified - Bị giới hạn số bài đăng
  LEVEL_1 = 1, // Cá nhân xác thực (CCCD) - Hộ kinh doanh nhỏ
  LEVEL_2 = 2, // Doanh nghiệp (GPKD) - Chuỗi, Công ty lớn
}
