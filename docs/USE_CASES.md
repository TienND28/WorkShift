# WorkShift · Mục tiêu, phạm vi và danh mục ca sử dụng

## 1. Mục tiêu và phạm vi

Người lao động có thể tìm việc ngắn hạn theo địa điểm và ngày làm, chọn nhiều ca trong cùng một tin và gửi một đơn. Nhà tuyển dụng xem được chính xác ca người lao động chọn để duyệt đúng nhu cầu. Đo hiệu quả bằng thời gian từ khi mở tin đến khi gửi đơn, tỷ lệ hoàn tất chọn ca và tỷ lệ ca đủ người.

| Giai đoạn | Bàn giao |
| --- | --- |
| Xác thực | Đăng ký và đăng nhập bằng email, phiên đăng nhập, Swagger và tài khoản mẫu. Đăng nhập Google tiếp tục dùng tại cổng tương ứng. |
| Duyệt giao diện | Tái sử dụng bố cục và tông vàng hiện tại. Duyệt luồng tuyển theo ca, hồ sơ, tin nhắn ghim đơn và tuyển nội bộ trước khi thay đổi API nghiệp vụ. |
| Sau khi chốt giao diện | Hoàn thiện dữ liệu hồ sơ, đơn theo ca, tin nhắn MongoDB, bộ phận, thành viên, thư mời và quản trị. |
| Mở rộng | Chấm công, bảng lương, đánh giá, thông báo và phân tích. |

Tài liệu dùng mã ổn định theo phân hệ. Làm mới mã phiên, sinh suất và gửi email là bước kỹ thuật trong luồng nghiệp vụ tương ứng. Phân quyền tổ chức và bộ phận thuộc phạm vi riêng với quyền quản trị hệ thống.

## 2. Danh mục ca sử dụng

| Mã | Ca sử dụng | Tác nhân chính | Giai đoạn | Điều kiện nghiệm thu chính |
| --- | --- | --- | --- | --- |
| AUTH-01 | Đăng ký tài khoản | Khách | Xác thực | Cổng tự xác định loại tài khoản. Email duy nhất, mật khẩu băm, hồ sơ vai trò được tạo cùng tài khoản. |
| AUTH-02 | Đăng nhập | Khách | Xác thực | Kiểm tra mật khẩu và quyền cổng. Sau khi đăng nhập, trả người dùng về trang đã mở hoặc đích hợp lệ. |
| AUTH-03 | Đăng xuất và duy trì phiên | Tài khoản | Xác thực | Phiên được làm mới khi hợp lệ. Đăng xuất thu hồi mã làm mới. |
| AUTH-04 | Đăng nhập quản trị | Quản trị viên hệ thống | Xác thực | Tài khoản được cấp bằng lệnh vận hành. Chỉ tài khoản có quyền hệ thống đăng nhập được tại cổng quản trị. |
| WRK-01 | Tìm và lọc việc làm | Khách, Người lao động | Duyệt giao diện | Tìm theo vị trí, khu vực và ngày làm. Kết quả chỉ gồm tin công khai còn hiệu lực. |
| WRK-02 | Xem tin và lịch tuyển dụng | Khách, Người lao động | Duyệt giao diện | Hiển thị thu nhập, địa điểm, lịch theo ngày và số chỗ từng ca. |
| WRK-03 | Quản lý hồ sơ cá nhân | Người lao động | Duyệt giao diện | Lưu họ tên, ngày sinh, nơi ở hiện tại và khu vực muốn làm việc. Nơi ở và khu vực mong muốn được lưu riêng. |
| WRK-04 | Quản lý tùy chọn tìm việc | Người lao động | Sau khi chốt giao diện | Lưu vị trí quan tâm và thời gian có thể làm. Tiếp tục tìm việc khi thông tin này để trống. |
| WRK-05 | Xem lịch làm việc | Người lao động | Duyệt giao diện | Hiển thị các ca đã được duyệt. Ca qua đêm thể hiện ngày kết thúc. |
| EMP-01 | Thiết lập hồ sơ tuyển dụng | Nhà tuyển dụng | Sau khi chốt giao diện | Ghi nhận người liên hệ, doanh nghiệp và thông tin xác minh theo chính sách tổ chức. |
| EMP-02 | Tạo và quản lý tin tuyển dụng | Nhà tuyển dụng có quyền | Duyệt giao diện | Đăng tin công khai hoặc tin nội bộ trong bộ phận. Sau khi tích hợp, hỗ trợ nháp, chỉnh sửa, đóng tin và lưu lịch sử. |
| EMP-03 | Lập lịch tuyển nhiều ca | Nhà tuyển dụng có quyền | Duyệt giao diện | Một tin có nhiều ngày và nhiều khung giờ mỗi ngày. Mỗi ca có mức thu nhập và số người cần tuyển. |
| EMP-04 | Quản lý mẫu ca và suất làm | Nhà tuyển dụng có quyền | Sau khi chốt giao diện | Tạo lịch từ mẫu, đóng ca hoặc điều chỉnh chỉ tiêu có kiểm tra các đơn liên quan. |
| APP-01 | Chọn ca và gửi đơn | Người lao động | Duyệt giao diện | Chọn nhiều ca cùng tin, loại trùng giờ, xác nhận một lần. Lựa chọn tạm hết khi rời phiên. |
| APP-02 | Theo dõi đơn ứng tuyển | Người lao động | Duyệt giao diện | Xem danh sách, trạng thái và chi tiết ca. Có thể mở hội thoại từ đơn. |
| APP-03 | Chỉnh ca hoặc rút đơn | Người lao động | Duyệt giao diện | Chỉnh ca hoặc rút khi đơn chờ phản hồi. Kiểm tra lại chỉ tiêu và trùng lịch khi lưu thực tế. |
| APP-04 | Xem hồ sơ và danh sách ca ứng tuyển | Nhà tuyển dụng có quyền | Duyệt giao diện | Lọc theo tin, ca và trạng thái. Hiển thị các ca mà từng ứng viên chọn. |
| APP-05 | Duyệt hoặc từ chối đơn | Nhà tuyển dụng có quyền | Duyệt giao diện | Bản duyệt dùng quyết định cho toàn bộ nhóm ca. Phiên bản tích hợp ghi nhận quyết định và phân suất trong cùng giao dịch. |
| CHAT-01 | Trao đổi theo đơn | Người lao động, Nhà tuyển dụng có quyền | Duyệt giao diện | Hai bên có hội thoại theo đơn và ghim ca ứng tuyển. Mở từ đơn hoặc từ mục tin nhắn. |
| CHAT-02 | Xem và chỉnh ca từ mục ghim | Người lao động | Duyệt giao diện | Mục ghim mở chi tiết ca hoặc dẫn về đơn. Chỉnh sửa cập nhật danh sách ghim từ cùng dữ liệu nguồn. |
| ORG-01 | Quản lý doanh nghiệp | Chủ sở hữu tổ chức | Sau khi chốt giao diện | Sửa hồ sơ doanh nghiệp và logo. Quyền được kiểm tra trong phạm vi tổ chức. |
| ORG-02 | Quản lý bộ phận và quyền | Chủ sở hữu, Quản trị viên tổ chức | Duyệt giao diện | Trang bộ phận gồm tin nội bộ và thành viên. Phân quyền đọc, đăng tuyển, duyệt đơn và quản lý thành viên theo bộ phận. |
| ORG-03 | Mời nhà tuyển dụng qua email | Người quản lý có quyền | Duyệt giao diện | Mời địa chỉ đã đăng ký vai trò nhà tuyển dụng. Khi tích hợp, xác nhận qua liên kết một lần, có hạn và ràng buộc đúng tài khoản. |
| ORG-04 | Phân người lao động vào bộ phận | Người quản lý có quyền | Duyệt giao diện | Chọn người lao động đã thuộc doanh nghiệp. Một người có thể thuộc nhiều bộ phận. |
| ORG-05 | Xem tin tuyển nội bộ | Thành viên bộ phận có quyền | Sau khi chốt giao diện | Truy cập qua trang bộ phận. Kiểm tra quyền khi lấy danh sách lẫn khi mở liên kết chi tiết. |
| ADM-01 | Quản lý tài khoản và báo cáo | Quản trị viên hệ thống | Sau khi chốt giao diện | Khóa tài khoản, xử lý báo cáo và lưu nhật ký quyết định. |
| ADM-02 | Xác minh doanh nghiệp và quản lý danh mục | Quản trị viên hệ thống | Sau khi chốt giao diện | Xác minh doanh nghiệp, cập nhật ngành nghề, vị trí và địa điểm. |
| OPS-01 | Ghi nhận và đối soát chấm công | Người lao động, Nhà tuyển dụng | Mở rộng | Chấm vào/ra, xử lý đến muộn hoặc vắng mặt, xem lịch sử. |
| OPS-02 | Quản lý bảng lương | Người lao động, Nhà tuyển dụng | Mở rộng | Tính lương, duyệt điều chỉnh, ghi nhận chi trả và xem lịch sử. |
| OPS-03 | Đánh giá sau ca và nhận thông báo | Người lao động, Nhà tuyển dụng | Mở rộng | Đánh giá sau ca hợp lệ, nhận thông báo và đánh dấu đã đọc. |
| OPS-04 | Xem số liệu | Người lao động, Nhà tuyển dụng, Quản trị viên | Mở rộng | Mỗi vai trò xem số liệu đúng phạm vi được cấp. |

## 3. Đặc tả luồng trọng tâm

### APP-01 · Chọn ca và gửi đơn

- **Tiền điều kiện**. Tin hiển thị được và còn ca nhận ứng tuyển.
- **Kích hoạt**. Người dùng mở tin và chọn ngày hoặc khung giờ.
- **Luồng chính**. Xem lịch theo ngày → chọn ca → kiểm tra danh sách đã chọn → xác thực ngay tại trang nếu cần → xác nhận gửi → xem đơn và đường dẫn hội thoại.
- **Luồng ngoại lệ**. Ca trùng giờ được đánh dấu khi chọn. Khi gửi hoặc duyệt, hệ thống kiểm tra lại ca đã đóng, ca đủ người và lịch đã xác nhận. Yêu cầu gửi lặp được xử lý để tránh tạo trùng đơn.
- **Hậu điều kiện**. Một đơn gắn với một tin và nhiều lựa chọn ca. Nhà tuyển dụng thấy đúng danh sách ca. Chỉ việc duyệt thành công mới xác nhận suất làm.
- **Quyết định cần chốt khi duyệt UI**. Bản duyệt ưu tiên một quyết định cho toàn đơn. Nếu duyệt từng phần, cần xác nhận trạng thái ở cấp ca và cách hiện ca chưa được duyệt.

### CHAT-02 · Ca được ghim trong tin nhắn

Ghim giữ mã đơn. Hội thoại tải trạng thái và ca hiện tại từ đơn, kèm nút mở chi tiết và chỉnh sửa khi đủ điều kiện. Khi đơn đã duyệt, thay đổi lịch dùng quy trình riêng; lịch sử đơn vẫn xem được.

### ORG-03 · Lời mời và tuyển nội bộ

Cổng công khai chỉ chứa tin công khai. Mỗi bộ phận có trang tuyển nội bộ riêng. Thành viên được cấp quyền truy cập qua mục bộ phận của mình. Quyền xem được áp dụng ở máy chủ cho cả danh sách, chi tiết và thao tác liên quan.

Nhà tuyển dụng được mời phải có tài khoản trước. Email mời chứa liên kết hết hạn, yêu cầu đăng nhập bằng đúng tài khoản. Xác nhận tạo tư cách thành viên và quyền theo bộ phận. Tư cách thành viên người lao động có thể liên kết với nhiều bộ phận.

## 4. Quy ước giao diện

Giữ bố cục và tông vàng của WorkShift trên các trang hiện có. Xác định cổng đăng nhập theo trang người dùng đang mở. Dùng tên mục ngắn, gồm **Việc làm theo ca**, **Ca đã chọn**, **Đơn ứng tuyển**, **Khu vực muốn làm việc** và **Tin tuyển nội bộ**. Đưa hướng dẫn vào đúng chỗ ra quyết định hoặc xử lý lỗi.

Tham khảo cách tổ chức tìm kiếm và bộ lọc theo khu vực, cùng việc tách cổng doanh nghiệp. [TopCV Việc làm](https://www.topcv.vn/tim-viec-lam-moi-nhat) · [TopCV Nhà tuyển dụng](https://tuyendung.topcv.vn/)

