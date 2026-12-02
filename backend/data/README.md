# Danh mục địa giới cũ

Nguồn: https://provinces.open-api.vn/api/v1/?depth=3 (phiên bản trước sáp nhập tháng 7/2025).
Tải ngày 2026-11-05; 63 tỉnh/thành, 696 quận/huyện, 10.051 xã/phường.
SHA-256: 87c64c32262f3d0ade57954668cdf1771c7718ca2c38cdcb3250c246b3f65c9b

Chạy `npm run db:import-locations` trong backend. Import trong một transaction, đối chiếu theo mã hành chính; chạy lại giữ nguyên UUID. Không xóa địa chỉ hoặc dữ liệu nghiệp vụ. Đây là danh mục lịch sử, không đại diện địa giới hiện hành.
