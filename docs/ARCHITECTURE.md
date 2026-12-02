# Kiến trúc nền tảng

## Nguyên tắc

Backend là modular monolith: một ứng dụng triển khai, chia module theo nghiệp vụ. Không tạo microservice hoặc lớp repository chỉ để bọc lại từng hàm CRUD của Prisma. Khi truy vấn và chính sách trở nên phức tạp, tách repository hoặc policy trong chính module sở hữu nó.

```text
backend/
  prisma/
    schema.prisma           Hợp đồng quan hệ, kiểu dữ liệu và index
    migrations/             SQL đánh số, bất biến sau khi áp dụng
  src/
    app.ts                  Ghép middleware và route, không mở cổng mạng
    server.ts               Khởi động, tác vụ hết hạn, dừng an toàn
    config/                 Cấu hình môi trường, upload, OpenAPI
    infrastructure/
      database/             Prisma client, transaction, migration, quyền DB
      logging/              Logger và nhật ký HTTP
    modules/
      auth/                 OAuth, token, phiên đăng nhập, onboarding
      users/                Thông tin tài khoản
      profiles/             Hồ sơ người lao động và nhà tuyển dụng
      organizations/        Tổ chức, thành viên, bộ phận
      catalog/              Ngành nghề và danh mục vị trí
      locations/            Địa điểm
      recruitment/
        jobs/               Tin tuyển dụng, mẫu ca, ngày ca, suất làm
        applications/       Đơn, lựa chọn ca, duyệt, hủy, hết hạn và audit
      chat/                 Hội thoại và trình bày đơn trong tin nhắn
    shared/
      enums/                Giá trị dùng chung
      http/                 Middleware, phản hồi và xử lý lỗi
      schemas/              Validation định danh
      validation/           Tích hợp Zod vào Express
      utils/                Hàm thuần dùng chung
  tests/
    unit/                   Kiểm thử không truy cập database
    integration.test.ts     Kiểm thử nghiệp vụ và ràng buộc PostgreSQL thật
    run-integration.ts      Vòng đời schema kiểm thử độc lập
```

## Trách nhiệm trong module

- `*.routes.ts`: URL, xác thực, phân quyền và validation.
- `*.controller.ts`: chuyển request thành lời gọi service, định dạng phản hồi HTTP.
- `*.schema.ts`: hợp đồng đầu vào bằng Zod, thông báo tiếng Việt.
- `*.service.ts`: chính sách nghiệp vụ, transaction và truy vấn Prisma.
- `*.types.ts`: kiểu hoặc enum riêng của module; không khai báo model lưu trữ khác Prisma.
- `*.mapper.ts`, `*.policy.ts`, `*.repository.ts`: tách khi cần, không tạo sẵn file rỗng.

Controller không truy vấn database. Module không import controller hoặc route của module khác. Không dùng `shared` làm nơi chứa nghiệp vụ của một module cụ thể. AI service chỉ trả kết quả xử lý; backend xác thực và quyết định lưu.

## Frontend

`app/` sở hữu router và provider toàn ứng dụng. `features/<domain>/` sở hữu page, component, hook, state và type của feature. Hook, store và type đăng nhập đã được gom vào `features/auth`; các page trang chủ nằm trong `features/home/pages`.

`components/` chứa giao diện tái sử dụng; `lib/api/` là lớp gọi HTTP và chuẩn hóa DTO. Không đưa Prisma client, thông tin kết nối DB hoặc quy tắc phân quyền vào frontend. `_id` trong một số DTO chat là khóa phản hồi đang được giao diện sử dụng; giá trị hiện là UUID, không phải ObjectId và không phản ánh cấu trúc lưu trữ.

### Trang công khai và đăng nhập

- `/`: trang chủ người lao động; tìm việc chuyển từ khóa và khu vực sang `/jobs/casual` bằng query string.
- `/employers`: trang chủ nhà tuyển dụng; dẫn tới thiết lập doanh nghiệp hoặc tạo tin tuyển dụng.
- `/login`, `/register`: xác thực trong cổng người lao động. `/employers/login`, `/employers/register`: xác thực trong cổng nhà tuyển dụng. Cổng gửi vai trò trực tiếp, giao diện quay về URL nội bộ hợp lệ hoặc đích mặc định theo tài khoản. Với thao tác ứng tuyển, hộp thoại xác thực ngay trên trang để giữ danh sách ca đã chọn.
- `/admin/login`: đăng nhập bằng tài khoản được cấp qua lệnh vận hành. Quyền quản trị hệ thống được kiểm tra từ tài khoản PostgreSQL.

`PublicLayout`, `SiteHeader` và `SiteFooter` dùng chung cho các trang công khai. `features/home/home.css` sở hữu dải màu trắng, kem, vàng và than ấm. Giữ bố cục và tông màu này khi thêm biểu mẫu hoặc luồng nghiệp vụ. Logo và favicon dùng cùng một biểu tượng chữ W. Danh sách việc làm lấy từ API thật, có trạng thái tải, trống và lỗi.

Backend xác minh token Google rồi ghi tài khoản, liên kết OAuth và hồ sơ theo vai trò trong cùng transaction. Tài khoản đã có vai trò khác sẽ bị từ chối khi đăng nhập nhầm cổng; việc chọn vai trò đồng thời được tuần tự hóa bằng khóa dòng tài khoản. Không tự cấp thêm quyền khi chuyển cổng đăng nhập.

## Thay đổi sau này

1. Xác định module sở hữu dữ liệu và quy tắc.
2. Sửa Prisma schema, tạo migration SQL mới; không sửa migration đã triển khai.
3. Đặt transaction ở phạm vi toàn bộ thao tác nghiệp vụ. Hàm nhận `Transaction` không tự mở transaction lồng nhau.
4. Kiểm tra quyền theo tài khoản và tổ chức đang tồn tại trong DB.
5. Thêm kiểm thử cho bất biến có thể bị phá vỡ; dùng schema riêng cho kiểm thử DB.
6. Kiểm tra type, build và cập nhật tài liệu nếu thay đổi ranh giới module.

Chưa mở rộng chấm công, bảng lương hoặc chức năng khác trong đợt chuyển nền này.

## Thông tin người lao động và giao diện

Người lao động không phải hoàn tất vị trí, khu vực và lịch rảnh khi đăng ký. Khi gửi đơn, backend kiểm tra tên, email, ngày sinh, giới tính và số điện thoại. `WorkerBasicsForm` dùng chung cho trang thông tin cơ bản và hộp thoại ứng tuyển; lưu xong tiếp tục gửi các ca đã chọn. Dữ liệu tùy chọn vẫn có thể chỉnh trong hồ sơ.

`styles/theme.css` định nghĩa nền, màu tương tác, viền, bóng và bo góc dùng chung cho trang công khai, hồ sơ, tuyển dụng và quản trị. Dùng lớp `ws-workspace`, `ws-workspace-header`, `ws-panel`, `ws-sidebar` cho các vùng tương ứng. Màu trạng thái lỗi, cảnh báo và thành công giữ ý nghĩa riêng.

## Thiết lập nhà tuyển dụng

Đăng ký chỉ ghi nhận vai trò nhà tuyển dụng, không yêu cầu chức vụ hoặc phân công nội bộ. Tên người liên hệ, thông tin doanh nghiệp, danh mục địa chỉ và email đã xác thực là điều kiện hoàn tất. Tọa độ bản đồ là tùy chọn; khi không định vị được, lưu địa chỉ chữ và để trống tọa độ thay vì dùng vị trí mặc định. Khi chỉ sửa thông tin khác, giữ tọa độ của địa chỉ không đổi. Hoàn tất thiết lập sẽ tạo tổ chức mặc định và mở trang quản lý. Quyền sở hữu tổ chức là quyền hệ thống của người tạo, không phải chức vụ phải chọn trong đăng ký.
