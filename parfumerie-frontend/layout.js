/**
 * layout.js – Chân trang dùng chung + thông tin cửa hàng.
 *  - Trang nào có <div id="site-footer"></div> sẽ được chèn chân trang.
 *  - Phần tử có data-shop="phone|email|address|hours|name" sẽ tự điền từ SHOP_INFO.
 *  - Trang tĩnh (<body data-static>) được bật sẵn menu mobile + trạng thái đăng nhập.
 * Muốn đổi số điện thoại, email, địa chỉ...: chỉ sửa SHOP_INFO bên dưới.
 */
const SHOP_INFO = {
  name: "PARFUMERIE",
  address: '123 Phố Huế, Hai Bà Trưng, Hà Nội',  // địa chỉ mẫu - đổi thành địa chỉ của bạn
  phone: '+84 901 234 567',
  email: 'support@parfumerie.vn',
  hours: '08:00 – 21:00, tất cả các ngày trong tuần',
};

function siteFooterHtml() {
  const i = SHOP_INFO;
  return `
  <footer id="contact" class="bg-cardBg border-t border-gray-800 pt-16 pb-10">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
        <div>
          <a href="index.html" class="font-serif text-2xl font-bold tracking-widest text-gold">PARFUMERIE</a>
          <p class="text-gray-400 text-sm font-light mt-4 leading-relaxed">Nước hoa cao cấp – định nghĩa phong cách của bạn.</p>
        </div>
        <div>
          <h4 class="font-serif font-semibold text-lg mb-4 text-gray-200">Khám phá</h4>
          <ul class="space-y-2 text-sm text-gray-400 font-light">
            <li><a href="index.html#products" class="hover:text-gold">Bộ sưu tập</a></li>
            <li><a href="gioi-thieu.html" class="hover:text-gold">Giới thiệu</a></li>
            <li><a href="lien-he.html" class="hover:text-gold">Liên hệ</a></li>
            <li><a href="orders.html" class="hover:text-gold">Đơn hàng của tôi</a></li>
            <li><a href="account.html" class="hover:text-gold">Tài khoản</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-serif font-semibold text-lg mb-4 text-gray-200">Chính sách</h4>
          <ul class="space-y-2 text-sm text-gray-400 font-light">
            <li><a href="chinh-sach.html#mua-hang" class="hover:text-gold">Mua hàng &amp; thanh toán</a></li>
            <li><a href="chinh-sach.html#giao-hang" class="hover:text-gold">Giao hàng</a></li>
            <li><a href="chinh-sach.html#doi-tra" class="hover:text-gold">Đổi trả</a></li>
            <li><a href="chinh-sach.html#bao-mat" class="hover:text-gold">Bảo mật thông tin</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-serif font-semibold text-lg mb-4 text-gray-200">Thông tin cửa hàng</h4>
          <ul class="space-y-3 text-sm text-gray-400 font-light">
            <li class="flex items-start gap-3"><i class="fa-solid fa-location-dot text-gold mt-1"></i><span>${escapeHtml(i.address)}</span></li>
            <li class="flex items-center gap-3"><i class="fa-solid fa-phone text-gold"></i><a href="tel:${escapeHtml(i.phone.replace(/\s/g, ''))}" class="hover:text-gold">${escapeHtml(i.phone)}</a></li>
            <li class="flex items-center gap-3"><i class="fa-solid fa-envelope text-gold"></i><a href="mailto:${escapeHtml(i.email)}" class="hover:text-gold">${escapeHtml(i.email)}</a></li>
          </ul>
        </div>
      </div>
      <div class="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 font-light">
        <span>&copy; ${new Date().getFullYear()} ${escapeHtml(i.name)}.</span>
        <span class="flex items-center gap-2">
          Thanh toán:
          <span class="border border-gray-700 rounded px-2 py-0.5">COD</span>
          <span class="border border-gray-700 rounded px-2 py-0.5">Chuyển khoản VietQR</span>
        </span>
      </div>
    </div>
  </footer>`;
}

document.addEventListener('DOMContentLoaded', () => {
  const footer = document.getElementById('site-footer');
  if (footer) footer.innerHTML = siteFooterHtml();

  document.querySelectorAll('[data-shop]').forEach((el) => {
    const value = SHOP_INFO[el.dataset.shop];
    if (value == null) return;
    el.textContent = value;
    if (el.dataset.shopLink === 'tel') el.href = 'tel:' + value.replace(/\s/g, '');
    if (el.dataset.shopLink === 'mail') el.href = 'mailto:' + value;
  });

  // Trang tĩnh không có script riêng nên tự bật menu mobile + trạng thái đăng nhập
  if (document.body.hasAttribute('data-static')) {
    updateHeaderAuth();
    const btn = document.getElementById('menu-btn');
    const menu = document.getElementById('mobile-menu');
    if (btn && menu) btn.addEventListener('click', () => menu.classList.toggle('hidden'));
  }
});
