# Thiết kế cơ sở dữ liệu

| Nguồn dữ liệu | Trách nhiệm |
| --- | --- |
| PostgreSQL | Tài khoản, phiên, hồ sơ, doanh nghiệp, thành viên, phân quyền, tin tuyển dụng, ca, suất làm, đơn và nhật ký nghiệp vụ. |
| MongoDB | Nội dung hội thoại, tin nhắn, mốc đọc và thông tin ghim tham chiếu mã đơn. |

Ở giai đoạn xác thực, API dùng PostgreSQL và kiểm tra kết nối MongoDB khi có `MONGODB_URI`. Các bảng hội thoại PostgreSQL bên dưới phục vụ luồng hiện có cho đến khi chuyển phần tin nhắn. Khi tích hợp, hội thoại tham chiếu UUID tài khoản và đơn theo PostgreSQL. Nội dung ghim lấy chi tiết ca từ đơn gốc. Quyền truy cập hội thoại được kiểm tra bằng quan hệ nghiệp vụ. Ghi đơn và gửi sự kiện đồng bộ thông qua outbox PostgreSQL với khóa chống xử lý trùng. Chỉ chuyển đường ghi sau khi kiểm tra đối soát và định nghĩa cách đọc dữ liệu lịch sử.

## Thiết kế PostgreSQL

## Nguồn cấu trúc

`backend/prisma/schema.prisma` mô tả 34 bảng nghiệp vụ; `_workshift_migrations` là bảng nội bộ theo dõi checksum. SQL migration bổ sung CHECK, partial index, trigger và các ràng buộc hoãn kiểm tra tới lúc commit. Đây là một thiết kế quan hệ mới, không dùng lớp giả lập MongoDB hay sao chép collection vào JSONB.

```mermaid
erDiagram
  USER ||--o{ USER_PROFILE : owns
  USER ||--o{ USER_SESSION : authenticates
  USER_PROFILE ||--o| WORKER_PROFILE : worker
  USER_PROFILE ||--o| EMPLOYER_PROFILE : employer
  ORGANIZATION ||--o{ ORGANIZATION_MEMBER : includes
  ORGANIZATION ||--o{ JOB_POSTING : publishes
  JOB_POSTING ||--o{ JOB : contains
  JOB ||--o{ JOB_SHIFT_TEMPLATE : defines
  JOB ||--o{ JOB_SHIFT_DATE : schedules
  JOB_SHIFT_DATE ||--o{ JOB_SHIFT_SLOT : offers
  USER ||--o{ APPLICATION : submits
  JOB_POSTING ||--o{ APPLICATION : receives
  APPLICATION ||--o{ APPLICATION_SHIFT : selects
  JOB_SHIFT_DATE ||--o{ APPLICATION_SHIFT : requested
  APPLICATION ||--o{ APPLICATION_EVENT : records
  APPLICATION ||--o| CHAT_MESSAGE : presented
  CONVERSATION ||--o{ CHAT_MESSAGE : contains
  CONVERSATION ||--o{ CONVERSATION_PARTICIPANT : includes
```

## Bất biến được bảo vệ

- UUID cho định danh; khóa ngoại cho tham chiếu, có chính sách xóa rõ ràng.
- Sở thích, ngày trong tuần, lịch rảnh, thành viên và các ca ứng tuyển nằm trong bảng liên kết.
- Số tiền dùng `DECIMAL(14,2)`. Suất làm lưu mức lương đã thỏa thuận lúc phân công; sửa lương ca không sửa thỏa thuận cũ.
- Ngày ca dùng `DATE`; thời điểm thực dùng `TIMESTAMPTZ`. Ngày và giờ được đối chiếu theo `Asia/Ho_Chi_Minh`, kể cả ca qua đêm và mốc `24:00`.
- Địa chỉ có khóa ghép để không ghép phường của huyện khác hoặc huyện của tỉnh khác. Các bảng địa điểm hiện trống; không kèm bộ địa giới cũ.
- Tổ chức phải có thành viên OWNER đang hoạt động trùng với chủ sở hữu. Khóa kiểm tra hoãn cho phép tạo tổ chức và thành viên trong cùng transaction.
- Bộ phận phải thuộc tổ chức của bài đăng và khớp danh mục vị trí.
- Đơn chỉ chọn ca thuộc đúng bài đăng. Mỗi phiên bản có audit tương ứng; audit chỉ thêm mới.
- Đơn ACCEPTED phải được phân công đủ các ca đã chọn. Đơn kết thúc không được giữ suất hoạt động.
- Số suất không vượt sức chứa; một người không thể nhận hai suất cùng ca hoặc các ca trùng thời gian.
- Duyệt nhiều ca nằm trong một transaction Serializable, có retry giới hạn khi tranh chấp. Một ca thất bại thì toàn bộ lần duyệt hoàn tác.
- Chat tham chiếu `applicationId`. Trạng thái, ca đã chọn và audit thuộc Application; client không thể tự cấp trạng thái bằng metadata.
- Số đơn và số suất đã nhận được tính từ bản ghi nghiệp vụ. Không duy trì nhiều bộ đếm đồng thời.

## Vận hành

`npm run db:migrate --prefix backend` chạy bằng `MIGRATION_DATABASE_URL` nếu có, khóa migration và kiểm tra checksum. Mỗi file SQL chạy trong transaction. Không chạy `prisma db push` hoặc `prisma migrate reset` trên database thật. Không sửa file migration đã áp dụng.

`npm run db:provision --prefix backend` cấp tài khoản `workshift_app` chỉ có quyền dữ liệu, tách khỏi tài khoản migration. Script lưu URL trong `.env` cục bộ, không in mật khẩu. Tài khoản ứng dụng không được thay đổi schema, xóa lịch sử audit hoặc đọc bảng migration.

TLS được yêu cầu cho kết nối từ xa. URI Aiven `sslmode=require` dùng được khi phát triển. Production bắt buộc cung cấp `DATABASE_CA_CERT` trỏ tới chứng chỉ CA tải từ Aiven để xác minh máy chủ. Không tắt xác minh chứng chỉ trong production. Pool mặc định 5 kết nối; tính tổng pool khi tăng số instance.

Lệnh làm trống chỉ dùng cho phát triển, cần tham số xác nhận:

```powershell
npm run db:reset --prefix backend -- --confirm-empty-database
```

Lệnh này dùng tài khoản migration và giữ schema, lịch sử migration. Không có backup, migration dữ liệu MongoDB hoặc seed tự động. Kiểm thử DB tạo và xóa schema tạm riêng; dữ liệu ứng dụng không bị thay đổi.

Khi thêm chấm công, bảng lương, nên tham chiếu suất đã phân công và lưu snapshot chính sách, tiền lương tại thời điểm phát sinh. Không tính lại lịch sử bằng nội dung bài đăng hiện tại.
