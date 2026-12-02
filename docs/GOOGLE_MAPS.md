# Cấu hình định vị địa chỉ

Danh mục tỉnh–huyện–xã cũ được lưu trong PostgreSQL, không phụ thuộc Google. Bản đồ dùng địa chỉ đầy đủ và Google Maps JavaScript Geocoder; kết quả có thể chưa chính xác với địa danh cũ, cần kiểm tra ghim trước khi lưu.

1. Mở https://console.cloud.google.com/ và chọn/tạo project; liên kết tài khoản thanh toán.
2. Trong APIs & Services → Library, bật **Maps JavaScript API** và **Geocoding API**. Luồng hiện tại không cần Places API.
3. Credentials → Create credentials → API key. Chọn Application restrictions: **Websites**. Thêm http://localhost:5173/*, http://127.0.0.1:5173/* và domain triển khai thực tế.
4. API restrictions: chỉ cho phép hai API trên. Đặt quota phù hợp và thông báo ngân sách.
5. Đặt VITE_GOOGLE_MAPS_API_KEY trong frontend/.env rồi khởi động lại Vite. OAuth Client ID dùng để đăng nhập là cấu hình khác.

Key trình duyệt xuất hiện trong bundle theo thiết kế: phải giới hạn domain và API. Không dùng key máy chủ trong biến VITE_. Không gọi Google Geocoding REST bằng key trình duyệt; luồng hiện tại sử dụng Geocoder của Maps JavaScript API.

Tài liệu: https://developers.google.com/maps/api-security-best-practices và https://developers.google.com/maps/documentation/geocoding/usage-and-billing
