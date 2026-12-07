# Kịch bản kiểm thử thủ công (chạy trước khi nộp / quay video demo)

Chuẩn bị: cấu hình `DB_PASSWORD` theo mật khẩu MySQL; `JWT_SECRET` (tùy chọn, mặc định đã có khóa local hợp lệ) và `ADMIN_PASSWORD` (tùy chọn, mặc định `admin123`). Chạy `DemoApplication`; mở `http://localhost:8080/index.html`. Chỉ chạy `database.sql` khi cần khởi tạo database mới vì file SQL có DROP TABLE và sẽ xóa dữ liệu cũ nếu chạy lại.

## Khách hàng
- [ ] Đăng ký tài khoản mới -> tự đăng nhập, header hiện tên
- [ ] Đăng ký trùng email -> báo lỗi "Email này đã được đăng ký"
- [ ] Đăng xuất / đăng nhập lại; sai mật khẩu -> báo lỗi
- [ ] Trang chủ: tìm theo từ khóa, lọc theo giới tính, thương hiệu, khoảng giá, sắp xếp giá tăng/giảm, "Xem thêm"
- [ ] Trang chủ: mỗi mùi hương chỉ có MỘT thẻ (279 dòng sản phẩm -> 147 thẻ), thẻ nhiều dung tích hiện "Từ ... đ" và nút "Chọn Dung Tích", thẻ một dung tích có nút "Thêm Vào Giỏ"
- [ ] Bấm "Xem thêm" nhiều lần: không có thẻ nào bị lặp hoặc thiếu
- [ ] Lọc theo khoảng giá / giới tính / thương hiệu: vẫn mỗi mùi hương một thẻ, tổng "Hiển thị x / y" khớp
- [ ] Chi tiết sản phẩm có nhiều dung tích (vd. Dior Sauvage Eau de Parfum): chọn dung tích đổi giá và tồn kho, thêm đúng dung tích vào giỏ
- [ ] Tên admin trên thanh menu hiển thị đúng "Quản trị viên" (không bị vỡ chữ)
- [ ] Thêm vào giỏ, tăng/giảm số lượng, xóa; thêm quá tồn kho -> báo lỗi
- [ ] Giỏ dưới 1.000.000đ -> phí ship 30.000đ; từ 1.000.000đ -> miễn phí
- [ ] Đặt hàng COD -> thấy mã đơn `PF...`, giỏ rỗng, kho giảm
- [ ] Đặt hàng chuyển khoản -> thấy QR VietQR đúng số tiền và nội dung
- [ ] Trang Đơn hàng của tôi: xem chi tiết, lịch sử trạng thái, hủy đơn đang chờ xác nhận -> kho được hoàn lại
- [ ] Trang Tài khoản: sửa họ tên/SĐT, đổi mật khẩu

## Admin (`admin@parfumerie.vn` / mật khẩu `admin123` nếu chưa đặt biến môi trường `ADMIN_PASSWORD`)
- [ ] Vào `admin.html` mở sẵn tab "Tổng quan": đủ 6 thẻ số liệu, biểu đồ doanh thu theo ngày, đơn theo trạng thái, top sản phẩm, sắp hết hàng
- [ ] Chưa có đơn nào: các số bằng 0 và hiện thông báo trống, không báo lỗi
- [ ] Đặt 1 đơn COD: "Tổng số đơn" và "Chờ xác nhận" tăng 1, doanh thu CHƯA tăng (chưa thanh toán)
- [ ] Giao đơn đó (DELIVERED) hoặc xác nhận đã nhận tiền (PAID): doanh thu và biểu đồ ngày hôm nay tăng đúng bằng tổng tiền đơn
- [ ] Hủy một đơn: không còn tính vào doanh thu và top sản phẩm
- [ ] Đổi khoảng 7 / 30 / 90 ngày: biểu đồ đổi theo; bấm thẻ "Chờ xác nhận" chuyển sang tab Đơn hàng đã lọc sẵn
- [ ] Hạ tồn kho một sản phẩm xuống ≤ 5: xuất hiện trong "Sắp hết hàng"
- [ ] Gọi `GET /api/admin/stats` bằng token khách -> 403
- [ ] Khách bình thường vào `admin.html` -> bị chuyển đi; gọi `/api/admin/orders` bằng token khách -> 403
- [ ] Tab Đơn hàng: thấy sản phẩm trong từng đơn, đổi trạng thái đúng luồng PENDING -> CONFIRMED -> SHIPPING -> DELIVERED
- [ ] Đổi trạng thái sai luồng (vd. PENDING -> DELIVERED) -> báo lỗi
- [ ] Đơn chuyển khoản: bấm "Xác nhận đã nhận tiền" -> PAID; đơn COD giao xong tự PAID
- [ ] Đơn đã hủy: không đổi được trạng thái thanh toán
- [ ] Tab Sản phẩm: vẫn liệt kê từng dung tích là một dòng, chuyển trang qua toàn bộ 279 dòng, tìm kiếm, thêm mới (chọn danh mục/thương hiệu bằng ô chọn), sửa, ngừng bán
- [ ] Sản phẩm vừa ngừng bán không còn hiện ở trang chủ

## Gợi ý lệnh nhanh (curl)
Xem mục 4 trong README.md.
