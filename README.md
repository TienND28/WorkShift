# WorkShift

WorkShift là nền tảng tìm việc và tuyển dụng theo ca. React phục vụ hai cổng riêng, Express xử lý API và PostgreSQL lưu dữ liệu có ràng buộc. Backend hỗ trợ kiểm tra kết nối MongoDB, phần lưu tin nhắn sẽ được tích hợp sau khi chốt giao diện.

## Cấu trúc

```text
backend/       API, nghiệp vụ, Prisma schema và SQL migrations
frontend/      React, TypeScript, Tailwind; tổ chức theo feature
ai-service/    FastAPI xử lý AI; không sở hữu dữ liệu nghiệp vụ
docs/          Kiến trúc, thiết kế database và quy ước mở rộng
```

## Chạy phát triển

Yêu cầu Node.js 22 LTS được khuyến nghị; phiên bản tối thiểu 20.19. Cài dependency riêng cho từng ứng dụng:

```powershell
npm ci --prefix backend
npm ci --prefix frontend
```

Điền `backend/.env` theo `.env.example`. Với cơ sở dữ liệu phát triển cục bộ, đặt `WORKSHIFT_POSTGRES_PASSWORD` và `WORKSHIFT_MONGO_PASSWORD` trong môi trường chạy Compose, sau đó chạy `docker compose up -d`. Đặt `DATABASE_URL` trỏ vào PostgreSQL cục bộ. Nếu có `MIGRATION_DATABASE_URL`, dùng cùng cơ sở dữ liệu cục bộ cho bước migration.

```powershell
npm run db:migrate --prefix backend
npm run db:seed-demo --prefix backend
npm run dev:api
npm run dev:web
```

Hai lệnh `dev` chạy ở hai terminal. AI service có hướng dẫn riêng trong [ai-service/README.md](ai-service/README.md).

Khi dùng dịch vụ cloud, đặt `DATABASE_URL` trỏ đến PostgreSQL Aiven và `MONGODB_URI` trỏ đến MongoDB Atlas trong `backend/.env`. PostgreSQL phục vụ đăng nhập và phải truy cập được để API khởi động. Backend kiểm tra kết nối MongoDB khi URI đã được cấu hình. Log khởi động dùng tiếng Anh và hiển thị địa chỉ API, Swagger hoặc nguyên nhân dừng.

- Người lao động đăng nhập tại `/login`. Tài khoản mẫu là `workshift-demo-worker@example.test`.
- Nhà tuyển dụng đăng nhập tại `/employers/login`. Tài khoản mẫu là `workshift-demo-employer@example.test`.
- Hai tài khoản mẫu dùng mật khẩu `WorkShift#Demo2026` và được nạp bằng lệnh trên khi trỏ vào PostgreSQL cục bộ.
- Quản trị viên đăng nhập tại `/admin/login`. Đặt `WORKSHIFT_ADMIN_EMAIL`, `WORKSHIFT_ADMIN_NAME` và `WORKSHIFT_ADMIN_PASSWORD` trong môi trường riêng của lệnh rồi chạy `npm run db:create-admin --prefix backend`. Email phải là tài khoản mới.
- Swagger có tại `/api/docs` và hợp đồng OpenAPI tại `/api/docs.json` trên cổng backend, mặc định `3000` theo cấu hình mẫu. `SWAGGER_ENABLED=false` tắt trang tài liệu.

Giao diện tông vàng phục vụ mặc định và tiếp tục dùng API hiện có. Để duyệt bản mẫu độc lập, đặt `VITE_WORKSHIFT_REVIEW_UI=true` trong `frontend/.env` và `WORKSHIFT_ENABLE_LEGACY_API=false` trong `backend/.env`, rồi khởi động lại hai ứng dụng. Bản duyệt giữ hồ sơ, tin và đơn mẫu trong bộ nhớ của phiên trang. PostgreSQL vẫn xử lý đăng ký và đăng nhập.

## Kiểm tra nền tảng

```powershell
npm run check --prefix backend
npm test --prefix backend
npm run test:integration --prefix backend
npm run build
```

Kiểm thử tích hợp tạo schema `workshift_test_<timestamp>` riêng trên PostgreSQL, chạy migration rồi xóa schema đó. Không nạp dữ liệu kiểm thử vào các bảng ứng dụng. Cần tài khoản migration có quyền tạo schema.

Đọc [mục tiêu và danh mục ca sử dụng](docs/USE_CASES.md), [kiến trúc](docs/ARCHITECTURE.md) và [thiết kế cơ sở dữ liệu](docs/DATABASE.md) trước khi mở rộng chức năng.
