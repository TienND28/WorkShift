export enum RelationshipType {
  FAVORITE = "FAVORITE", // Ưu tiên: Nhân viên ruột, làm tốt, thái độ ngoan
  NORMAL = "NORMAL", // Mặc định
  RESTRICTED = "RESTRICTED", // "Dự bị": Làm kém, hay đi muộn -> Chỉ hiển thị khi bí người
  BLOCKED = "BLOCKED", // "Cấm cửa": Ăn cắp, phá hoại -> Chặn không cho nộp đơn
}
