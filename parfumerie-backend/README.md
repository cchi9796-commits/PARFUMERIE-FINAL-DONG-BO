# Parfumerie Backend (Spring Boot + MySQL + JWT)

Java 17 · Spring Boot (theo `pom.xml` của bạn) · Spring Security + JWT · Spring Data JPA · MySQL

## 1. Chạy dự án (IntelliJ IDEA)

- [ ] Cài MySQL 8.0.16+ (cần để CHECK constraint hoạt động)
- [ ] Chạy file `database.sql` trong zip này (tạo 10 bảng + 52 thương hiệu + 279 dòng sản phẩm mẫu (147 mùi hương)). **Cảnh báo:** file tự `DROP TABLE` các bảng của dự án trước khi tạo lại, nên chạy lại sẽ mất đơn hàng và người dùng cũ
- [ ] Cấu hình `DB_PASSWORD` theo mật khẩu MySQL của máy. `JWT_SECRET` và `ADMIN_PASSWORD` có giá trị mặc định phục vụ chạy local/demo; nên thay bằng giá trị riêng khi triển khai thật.
- [ ] Thay thông tin ngân hàng `app.bank.*` bằng thông tin thật nếu muốn demo chuyển khoản (giá trị hiện tại chỉ là mẫu).
- [ ] Mở project bằng IntelliJ (chọn thư mục chứa `pom.xml`), chờ Maven tải thư viện, chạy `DemoApplication`
- [ ] Tài khoản ADMIN dùng email `admin@parfumerie.vn`; mật khẩu mặc định local là `admin123`, hoặc lấy từ `ADMIN_PASSWORD` nếu đã cấu hình. Khi khởi động, backend đồng bộ mật khẩu, vai trò `ADMIN` và trạng thái `ACTIVE` cho tài khoản này.

Frontend: copy các file `.html/.css/.js` vào `src/main/resources/static/` rồi mở `http://localhost:8080/index.html`
(hoặc chạy bằng Live Server, CORS đã cho phép `localhost` mọi cổng). Không mở HTML bằng cách bấm đúp (`file://`) vì trình duyệt sẽ chặn gọi API.

### Cấu hình trên Windows PowerShell
Mở PowerShell tại thư mục backend và đặt biến môi trường cho cửa sổ hiện tại (thay các giá trị mẫu bằng thông tin của máy bạn):

```powershell
$env:DB_PASSWORD = "MAT_KHAU_MYSQL_CUA_BAN"
$env:JWT_SECRET = "THAY_BANG_CHUOI_BI_MAT_DAI_IT_NHAT_32_KY_TU" # tùy chọn; tối thiểu 32 ký tự
$env:ADMIN_PASSWORD = "MAT_KHAU_ADMIN_BAN_TU_CHON" # tùy chọn; mặc định admin123

# Sau đó chạy ứng dụng trong IntelliJ hoặc bằng Maven:
# mvn spring-boot:run
```

Các biến trên chỉ tồn tại trong cửa sổ PowerShell hiện tại. Nếu chạy bằng IntelliJ, khai báo chúng trong **Run > Edit Configurations > Environment variables**. Không đưa mật khẩu thật hoặc JWT secret lên Git.

**Lưu ý về dữ liệu:** `database.sql` có lệnh `DROP TABLE` để tạo lại 10 bảng. Chỉ chạy trên database thử nghiệm hoặc sao lưu trước; chạy lại sẽ xóa tài khoản, giỏ hàng và đơn hàng hiện có.

## 2. Xác thực

Đăng nhập/đăng ký trả về `token`. Mọi API cần đăng nhập gửi kèm header:
`Authorization: Bearer <token>`

Lỗi luôn có dạng `{ "status": 400, "message": "...", "errors": { "tenTruong": "..." } }`
(`errors` chỉ có khi lỗi validate).

## 3. Danh sách API (khớp 5 nhóm chức năng cốt lõi)

### Nhóm 1 - Tài khoản
| Method | URL | Quyền | Ghi chú |
|---|---|---|---|
| POST | `/api/auth/register` | công khai | `{fullName,email,password,phone?}` -> 201 + token |
| POST | `/api/auth/login` | công khai | `{email,password}` -> token + user |
| POST | `/api/auth/logout` | đăng nhập | JWT stateless: frontend tự xóa token |
| GET | `/api/users/me` | đăng nhập | xem thông tin |
| PUT | `/api/users/me` | đăng nhập | `{fullName,phone?}` cập nhật thông tin |
| PUT | `/api/users/me/password` | đăng nhập | `{currentPassword,newPassword}` |

### Nhóm 2 - Xem / tìm kiếm / lọc sản phẩm
(`GET /api/brands` và `GET /api/categories` công khai, dùng cho bộ lọc và form admin)
| Method | URL | Ghi chú |
|---|---|---|
| GET | `/api/products` | tham số: `keyword, brandId, categoryId, gender(NAM/NU/UNISEX), minPrice, maxPrice, featured, sort(price_asc/price_desc/name/newest), page, size` |
| GET | `/api/products/{id}` | chi tiết |
| GET | `/api/brands` | danh sách thương hiệu cho bộ lọc |
| GET | `/api/categories` | danh sách danh mục (dùng cho form thêm/sửa sản phẩm của admin) |

Ví dụ: `/api/products?gender=NAM&brandId=1&sort=price_asc&page=0&size=12`
Kết quả: `{content:[...], page, size, totalElements, totalPages}`

### Nhóm 3 - Giỏ hàng (đăng nhập)
| Method | URL | Body |
|---|---|---|
| GET | `/api/cart` | |
| POST | `/api/cart/items` | `{productId, quantity}` (cộng dồn nếu đã có) |
| PUT | `/api/cart/items/{itemId}` | `{quantity}` |
| DELETE | `/api/cart/items/{itemId}` | |
| DELETE | `/api/cart` | xóa hết |

Mọi API giỏ hàng trả về `{items:[{itemId,productId,name,volume,image,unitPrice,quantity,stock,lineTotal}], totalQuantity, subtotal, shippingFee, total}` (phí ship và tổng do backend tính, frontend chỉ hiển thị)

### Nhóm 4 - Đặt hàng & quản lý đơn
| Method | URL | Quyền | Ghi chú |
|---|---|---|---|
| POST | `/api/orders` | đăng nhập | `{recipientName,recipientPhone,shippingAddress,paymentMethod(COD/BANK_TRANSFER),note?}` đặt hàng từ giỏ |
| GET | `/api/orders` | đăng nhập | đơn của tôi |
| GET | `/api/orders/{id}` | đăng nhập | chi tiết (kèm `history`, `bankTransfer`) |
| PUT | `/api/orders/{id}/cancel` | đăng nhập | chỉ khi đang `PENDING` |
| GET | `/api/admin/orders?status=&page=&size=` | ADMIN | tất cả đơn |
| GET | `/api/admin/orders/{id}` | ADMIN | |
| PUT | `/api/admin/orders/{id}/status` | ADMIN | `{status,note?}` |
| PUT | `/api/admin/orders/{id}/payment-status` | ADMIN | `{paymentStatus: PAID/UNPAID/REFUNDED}` xác nhận đã nhận chuyển khoản; không đổi được với đơn đã hủy |

Luồng trạng thái: `PENDING -> CONFIRMED -> SHIPPING -> DELIVERED`, hủy được ở `PENDING/CONFIRMED`.
Đặt hàng sẽ trừ kho; hủy đơn sẽ hoàn kho. COD tự chuyển `PAID` khi `DELIVERED`.
Phí ship 30.000đ, miễn phí từ 1.000.000đ (chỉnh trong `application.properties`).
Với `BANK_TRANSFER`, response có `bankTransfer.qrUrl` (ảnh VietQR đúng số tiền và nội dung = `orderCode`) để trang checkout hiển thị.

### Nhóm 5 - Quản trị sản phẩm (ADMIN)
| Method | URL | Ghi chú |
|---|---|---|
| GET | `/api/admin/products` | thấy cả sản phẩm `INACTIVE`, lọc thêm `status` |
| GET | `/api/admin/products/{id}` | |
| POST | `/api/admin/products` | xem body mẫu bên dưới |
| PUT | `/api/admin/products/{id}` | cùng body; `imageUrls` bỏ trống = giữ ảnh cũ |
| DELETE | `/api/admin/products/{id}` | xóa mềm -> `INACTIVE` (vì còn ràng buộc với giỏ/đơn hàng) |

```json
{
  "categoryId": 1, "brandId": 1, "sku": "PAR-007", "name": "Noir Absolu",
  "price": 3200000, "originalPrice": 3600000, "gender": "NAM",
  "fragranceNotes": "Gỗ Tuyết Tùng & Da", "volume": "100ml", "concentration": "Eau de Parfum",
  "description": "Mô tả...", "stock": 25, "featured": false, "status": "ACTIVE",
  "imageUrls": ["https://.../anh-chinh.jpg", "https://.../anh-phu.jpg"]
}
```


### Nhóm 6 - Thống kê / dashboard (ADMIN)
| Method | Đường dẫn | Quyền | Ghi chú |
|---|---|---|---|
| GET | `/api/admin/stats?days=30` | ADMIN | `days` từ 1 đến 365 (mặc định 30) |

Trả về: `totalRevenue`, `totalOrders`, `pendingOrders`, `totalCustomers`, `activeProducts`, `lowStockProducts`, `periodRevenue`, `periodOrders`, `ordersByStatus[]`, `daily[]` (doanh thu và số đơn từng ngày), `topProducts[]` (5 mùi bán chạy), `lowStock[]` (tối đa 5 sản phẩm tồn kho ≤ 5).

Quy ước: **doanh thu = tổng tiền các đơn đã thanh toán (PAID) và không bị hủy**; số đơn theo ngày và top sản phẩm không tính đơn đã hủy; top sản phẩm gộp các dung tích cùng tên. Trang `admin.html` hiển thị ở tab "Tổng quan" (biểu đồ vẽ bằng CSS, không dùng thư viện ngoài).
## 4. Thử nhanh bằng curl / Postman

```bash
# 1. Đăng nhập admin
curl -X POST localhost:8080/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@parfumerie.vn","password":"MAT_KHAU_ADMIN_DA_CAU_HINH"}'

# 2. Xem sản phẩm nam, giá tăng dần
curl "localhost:8080/api/products?gender=NAM&sort=price_asc"

# 3. Đăng ký khách -> lấy token -> thêm giỏ -> đặt hàng
curl -X POST localhost:8080/api/auth/register -H "Content-Type: application/json" \
  -d '{"fullName":"Nguyen Van A","email":"a@gmail.com","password":"123456"}'
curl -X POST localhost:8080/api/cart/items -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" -d '{"productId":1,"quantity":2}'
curl -X POST localhost:8080/api/orders -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"recipientName":"Nguyen Van A","recipientPhone":"0901234567","shippingAddress":"Hà Nội","paymentMethod":"BANK_TRANSFER"}'

# 4. Khách gọi API admin phải bị 403
curl -i localhost:8080/api/admin/orders -H "Authorization: Bearer TOKEN_KHACH"
```

## 5. Cấu trúc thư mục

```
config/      AppProperties, SecurityConfig, DataInitializer (tạo admin)
security/    JwtService, JwtAuthFilter, CustomUserDetailsService, CurrentUser
entity/      User, Category, Brand, Product, ProductImage, Cart, CartItem,
             CustomerOrder (bảng orders), OrderItem, OrderStatusHistory + các enum
repository/  Spring Data JPA
dto/         request/response dạng record (có validate)
service/     nghiệp vụ (@Transactional)
controller/  REST API
exception/   ApiException + GlobalExceptionHandler
```

## 6. Ghi chú thiết kế
> Nếu tài khoản admin đã được tạo trước khi sửa lỗi font, chạy một lần: `UPDATE users SET full_name = 'Quản trị viên' WHERE role = 'ADMIN';` (kết nối MySQL bằng utf8mb4), hoặc xóa dòng admin để backend tự tạo lại.


- Tên hiển thị của shop là **PARFUMERIE**; `parfumerie` là tên mã dự án (database, package, key localStorage). Mã đơn có dạng `PF` + thời gian, tài khoản ngân hàng mẫu là `PARFUMERIE PERFUME HOUSE`.
- Entity đặt tên `CustomerOrder` (không dùng `Order`) vì ORDER là từ khóa của JPQL.
- `database.sql` chỉ có 10 bảng đang được backend dùng (users, categories, brands, products, product_images, carts, cart_items, orders, order_items, order_status_history). Các bảng `addresses`, `payments`, `reviews` đã bỏ vì chưa có chức năng tương ứng.
- Dữ liệu sản phẩm là dữ liệu mẫu minh họa (giá, tồn kho, mô tả, ảnh).
- **Mỗi dung tích là một dòng trong bảng `products`** (có SKU, giá, tồn kho riêng), các dòng **cùng tên** được coi là một mùi hương. `GET /api/products` (công khai) chỉ trả MỘT dòng đại diện cho mỗi mùi hương (dòng id nhỏ nhất khớp bộ lọc), kèm `variants[]` gồm mọi dung tích `{id, sku, volume, price, originalPrice, stock}`; `GET /api/products/{id}` cũng trả `variants[]`. Trang chủ vì vậy chỉ hiện một thẻ ("Từ ... đ", nút "Chọn dung tích"), khách chọn dung tích ở trang chi tiết. Quản trị (`/api/admin/products`) vẫn liệt kê từng dòng.
- Muốn thêm một dung tích mới cho mùi hương đã có: thêm sản phẩm mới trong trang admin với **đúng tên cũ**, SKU khác và dung tích khác.
- File `application.properties` được Spring Boot đọc theo ISO-8859-1, nên chữ có dấu (vd. tên admin) phải viết bằng mã `\uXXXX`.
- JWT secret và mật khẩu ADMIN được đọc từ biến môi trường; không lưu giá trị bí mật trực tiếp trong source code. Thông tin ngân hàng mặc định vẫn là dữ liệu mẫu, phải thay trước khi demo chuyển khoản thật.

## 7. Chưa làm

- Admin thêm/sửa thương hiệu (hiện thêm bằng SQL), quên mật khẩu, đăng nhập Google/Facebook
- Thanh toán `ONLINE` (đang từ chối), tự động xác nhận chuyển khoản qua webhook (hiện admin bấm xác nhận)
- Upload ảnh (hiện dùng URL ảnh)
