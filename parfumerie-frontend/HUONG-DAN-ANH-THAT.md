# Thay ảnh minh họa bằng ảnh thật

Hiện mọi sản phẩm đã dùng ảnh thật trong `images/photos/` (xem `images/photos/DANH-SACH-ANH.md`). 116 mùi hương đang dùng ảnh của hãng khác để minh họa. Bạn có thể thay dần bằng ảnh đúng sản phẩm, không cần sửa code.

## 1. Đặt tên file ảnh
- Mỗi mùi hương có một **slug** trong cột đầu của `tools/perfumes.csv` (mở bằng Excel).
  Ví dụ: `dior-sauvage-eau-de-parfum`, `chanel-no-5-eau-de-parfum`.
- Đặt ảnh vào thư mục `images/products/` với tên `<slug>.jpg` (cũng nhận `.jpeg`, `.png`, `.webp`).
  Ví dụ: `images/products/dior-sauvage-eau-de-parfum.jpg`.
- Một ảnh dùng chung cho mọi dung tích của mùi đó (50ml, 100ml...).
- Chỉ cần có ảnh cho một số mùi trước cũng được, mùi nào chưa có vẫn dùng ảnh minh họa hiện tại.

## 2. Quy cách ảnh nên dùng
- Ảnh vuông, từ 800×800 trở lên, nền trắng hoặc trong suốt, chai nằm giữa.
- Dung lượng dưới khoảng 300 KB mỗi ảnh để trang tải nhanh.
- Cố gắng dùng cùng một kiểu nền cho mọi ảnh để trang chủ nhìn đồng đều.

## 3. Lấy ảnh ở đâu
Ảnh sản phẩm của các hãng có bản quyền, nên:
- Ưu tiên ảnh **tự chụp**, hoặc ảnh trên trang chính thức của hãng / nhà phân phối mà bạn được phép dùng.
- Ảnh trên Wikimedia Commons: kiểm tra giấy phép (CC) và ghi nguồn đúng yêu cầu.
- **Tải ảnh về lưu trong thư mục `images/products/`**, đừng dán link ảnh của trang khác vào web (link dễ chết, và đó là hotlink).
- Ghi nguồn ảnh vào báo cáo, ví dụ "Ảnh sản phẩm minh họa: ..." để đúng quy định của môn học.

## 4. Nhập ảnh vào cơ sở dữ liệu
Chạy trong thư mục frontend (cần JDK, máy bạn đã có JDK 21):

```
java tools/ImportImages.java
```

Công cụ sẽ:
- báo đã tìm thấy ảnh cho bao nhiêu mùi hương,
- liệt kê ảnh đặt **sai tên** (không khớp slug nào),
- liệt kê mùi nào còn thiếu ảnh,
- tạo file `tools/update-images.sql`.

Sau đó nạp file SQL đó vào MySQL:

```
mysql -u TEN_USER -p --default-character-set=utf8mb4 < tools/update-images.sql
```

(hoặc mở file trong MySQL Workbench rồi chạy). Tải lại trang chủ (Ctrl+F5) là thấy ảnh thật. Ảnh thứ hai của mỗi sản phẩm (thẻ nốt hương) vẫn giữ nguyên.

## 5. Lưu ý
- Chạy lại `parfumerie-database.sql` sẽ đưa ảnh về bộ ảnh minh họa ban đầu. Khi đó chạy lại bước 4 để áp dụng lại ảnh bạn đã thêm.
- Chỉ muốn đổi ảnh một sản phẩm lẻ: dùng ô "URL ảnh" trong trang admin, nhập `images/products/ten-file.jpg`.
- Thư mục `images/` phải nằm cạnh `index.html`.
