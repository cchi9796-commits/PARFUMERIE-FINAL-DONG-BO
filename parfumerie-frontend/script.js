/**
 * script.js – Trang chủ: sản phẩm + tìm kiếm/lọc + giỏ hàng
 */
let currentPage = 0;
let totalPages = 1;
let currentFilters = {};

document.addEventListener('DOMContentLoaded', () => {
  updateHeaderAuth();
  setupMobileMenu();
  setupCartDrawer();
  setupFilters();
  loadBrands();
  loadProducts(true);
  if (isLoggedIn()) refreshCartBadge();
});

function setupMobileMenu() {
  const btn = document.getElementById('menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (btn && menu) btn.addEventListener('click', () => menu.classList.toggle('hidden'));
}

function setupCartDrawer() {
  const cartBtn = document.getElementById('cart-btn');
  const closeBtn = document.getElementById('close-cart');
  const backdrop = document.getElementById('cart-backdrop');
  if (cartBtn) {
    cartBtn.addEventListener('click', () => {
      if (!requireLogin('index.html')) return;
      openCart();
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', closeCart);
  if (backdrop) backdrop.addEventListener('click', closeCart);
}

function openCart() {
  const drawer = document.getElementById('cart-drawer');
  if (drawer) {
    drawer.classList.remove('hidden');
    loadCartItems();
  }
}

function closeCart() {
  const drawer = document.getElementById('cart-drawer');
  if (drawer) drawer.classList.add('hidden');
}

/* ========== Filters ========== */
function setupFilters() {
  const searchInput = document.getElementById('search-input');
  const genderSelect = document.getElementById('filter-gender');
  const brandSelect = document.getElementById('filter-brand');
  const sortSelect = document.getElementById('filter-sort');
  const priceSelect = document.getElementById('filter-price');
  const searchBtn = document.getElementById('search-btn');
  const resetBtn = document.getElementById('reset-filters');
  const loadMoreBtn = document.getElementById('load-more-btn');

  if (searchBtn) searchBtn.addEventListener('click', applyFilters);
  if (searchInput) {
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyFilters();
    });
  }
  if (genderSelect) genderSelect.addEventListener('change', applyFilters);
  if (brandSelect) brandSelect.addEventListener('change', applyFilters);
  if (sortSelect) sortSelect.addEventListener('change', applyFilters);
  if (priceSelect) priceSelect.addEventListener('change', applyFilters);
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (genderSelect) genderSelect.value = '';
      if (brandSelect) brandSelect.value = '';
      if (sortSelect) sortSelect.value = 'newest';
      if (priceSelect) priceSelect.value = '';
      applyFilters();
    });
  }
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      if (currentPage + 1 < totalPages) {
        currentPage++;
        loadProducts(false);
      }
    });
  }
}

function applyFilters() {
  currentPage = 0;
  currentFilters = {
    keyword: document.getElementById('search-input')?.value?.trim() || '',
    gender: document.getElementById('filter-gender')?.value || '',
    brandId: document.getElementById('filter-brand')?.value || '',
    price: document.getElementById('filter-price')?.value || '',
    sort: document.getElementById('filter-sort')?.value || 'newest',
  };
  loadProducts(true);
}

async function loadBrands() {
  const select = document.getElementById('filter-brand');
  if (!select) return;
  try {
    const brands = await api('/api/brands');
    brands.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b.id;
      opt.textContent = b.name;
      select.appendChild(opt);
    });
  } catch {
    /* ignore */
  }
}

async function loadProducts(reset) {
  const grid = document.getElementById('product-grid');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const resultInfo = document.getElementById('result-info');
  if (!grid) return;

  if (reset) {
    grid.innerHTML = `
      <div class="col-span-full text-center py-16 text-gray-400">
        <i class="fa-solid fa-spinner fa-spin text-2xl text-gold mb-3"></i>
        <p>Đang tải sản phẩm...</p>
      </div>`;
  }

  const params = new URLSearchParams();
  params.set('page', String(currentPage));
  params.set('size', '12');
  if (currentFilters.keyword) params.set('keyword', currentFilters.keyword);
  if (currentFilters.gender) params.set('gender', currentFilters.gender);
  if (currentFilters.brandId) params.set('brandId', currentFilters.brandId);
  if (currentFilters.price) {
    // value dạng "min-max", ví dụ "1000000-3000000" hoặc "5000000-" (không giới hạn trên)
    const [min, max] = currentFilters.price.split('-');
    if (min) params.set('minPrice', min);
    if (max) params.set('maxPrice', max);
  }
  if (currentFilters.sort) params.set('sort', currentFilters.sort);

  try {
    const data = await api('/api/products?' + params.toString());
    const products = data.content || [];
    totalPages = data.totalPages || 1;

    if (resultInfo) {
      resultInfo.textContent = `Hiển thị ${Math.min((currentPage + 1) * 12, data.totalElements)} / ${data.totalElements} sản phẩm`;
    }

    if (reset && products.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-16 text-gray-400">
          <p>Không tìm thấy sản phẩm phù hợp.</p>
        </div>`;
      if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
      return;
    }

    const html = products.map((p) => productCard(p)).join('');
    if (reset) {
      grid.innerHTML = html;
    } else {
      // remove spinner if any leftover
      const spinner = grid.querySelector('.col-span-full');
      if (spinner) spinner.remove();
      grid.insertAdjacentHTML('beforeend', html);
    }

    if (loadMoreBtn) {
      if (currentPage + 1 < totalPages) loadMoreBtn.classList.remove('hidden');
      else loadMoreBtn.classList.add('hidden');
    }
  } catch (err) {
    console.error(err);
    if (reset) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-16 text-red-400">
          <p>Không thể tải sản phẩm. Kiểm tra backend đang chạy tại localhost:8080.</p>
          <p class="text-sm mt-2 text-gray-500">${escapeHtml(err.message)}</p>
        </div>`;
    }
    if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
  }
}

function productCard(p) {
  const FALLBACK = 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=700&q=80';
  const img = escapeHtml(p.primaryImage || (p.images && p.images[0]) || FALLBACK);
  const gender = genderLabel(p.gender);
  const notes = p.fragranceNotes || '';
  // Một mùi hương có thể có nhiều dung tích: thẻ chỉ hiện một lần, chọn dung tích ở trang chi tiết
  const variants = p.variants && p.variants.length ? p.variants : [p];
  const multi = variants.length > 1;
  const pct = multi ? Math.max(...variants.map(discountPercent)) : discountPercent(p);
  const soldOut = variants.every((v) => v.stock <= 0);
  const minPrice = Math.min(...variants.map((v) => Number(v.price)));

  // Các nhãn góc trái trên: giảm giá, Best Seller, hết hàng
  const badges = [
    pct ? `<span class="bg-red-600 text-white text-[10px] font-bold px-2.5 py-1">${multi ? 'Đến ' : ''}-${pct}%</span>` : '',
    p.featured ? `<span class="bg-gold text-black text-[10px] font-bold uppercase tracking-widest px-2.5 py-1">Best Seller</span>` : '',
    soldOut ? `<span class="bg-gray-700 text-gray-200 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1">Hết hàng</span>` : '',
  ].join('');
  const badgeBox = badges ? `<div class="absolute top-3 left-3 z-10 flex flex-col items-start gap-1">${badges}</div>` : '';
  const volumeText = multi ? variants.map((v) => v.volume).filter(Boolean).join(' · ') : p.volume;
  const volumeBadge = volumeText
    ? `<span class="absolute top-3 right-3 z-10 bg-black/70 text-gold text-[10px] font-semibold px-2 py-1 rounded">${escapeHtml(volumeText)}</span>`
    : '';
  const oldPrice = !multi && pct
    ? `<span class="block text-xs text-gray-500 line-through leading-none mb-1">${formatPrice(p.originalPrice)}</span>`
    : '';
  const priceHtml = multi
    ? `<span class="block text-xs text-gray-400 leading-none mb-1">Từ</span><span class="font-serif text-lg font-bold text-gold">${formatPrice(minPrice)}</span>`
    : `${oldPrice}<span class="font-serif text-lg font-bold text-gold">${formatPrice(p.price)}</span>`;
  const button = soldOut
    ? `<button disabled class="border border-gray-700 text-gray-500 px-4 py-2 text-xs uppercase tracking-wider font-semibold cursor-not-allowed">Hết hàng</button>`
    : multi
      ? `<a href="product-detail.html?id=${p.id}"
                  class="bg-transparent border border-gold text-gold hover:bg-gold hover:text-black px-4 py-2 text-xs uppercase tracking-wider font-semibold transition-all">
            Chọn Dung Tích
          </a>`
      : `<button onclick="addToCart(${p.id})"
                  class="bg-transparent border border-gold text-gold hover:bg-gold hover:text-black px-4 py-2 text-xs uppercase tracking-wider font-semibold transition-all">
            Thêm Vào Giỏ
          </button>`;

  return `
    <div class="bg-cardBg rounded border border-gray-800 group hover:border-gold/50 transition-all duration-300 flex flex-col justify-between overflow-hidden">
      <a href="product-detail.html?id=${p.id}" class="relative overflow-hidden bg-black/40 h-80 block">
        ${badgeBox}${volumeBadge}
        <img src="${img}" alt="${escapeHtml(p.name)}"
             class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${soldOut ? 'opacity-60' : ''}"
             onerror="this.src='${FALLBACK}'">
      </a>
      <div class="p-6 flex flex-col flex-grow justify-between">
        <div>
          <span class="text-xs text-gray-400 tracking-wider uppercase block mb-1">${gender}${notes ? ' • ' + escapeHtml(notes) : ''}</span>
          <a href="product-detail.html?id=${p.id}">
            <h3 class="font-serif text-xl font-bold mb-2 group-hover:text-gold transition-colors">${escapeHtml(p.name)}</h3>
          </a>
          <p class="text-gray-400 text-sm font-light line-clamp-2 mb-4">${escapeHtml(p.description || '')}</p>
        </div>
        <div class="flex items-end justify-between pt-4 border-t border-gray-800">
          <div>
            ${priceHtml}
          </div>
          ${button}
        </div>
      </div>
    </div>`;
}

/* ========== Cart ========== */
async function addToCart(productId, quantity = 1) {
  if (!requireLogin('index.html')) return;
  try {
    const cart = await api('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
    updateCartUI(cart);
    showToast('Đã thêm vào giỏ hàng', 'success');
  } catch (err) {
    showToast(err.message || 'Không thể thêm vào giỏ', 'error');
  }
}

async function loadCartItems() {
  const container = document.getElementById('cart-items');
  if (!container) return;
  container.innerHTML = '<p class="text-center text-gray-500 py-8">Đang tải...</p>';
  try {
    const cart = await api('/api/cart');
    updateCartUI(cart);
  } catch (err) {
    container.innerHTML = `<p class="text-center text-red-400 py-8">${escapeHtml(err.message)}</p>`;
  }
}

function updateCartUI(cart) {
  const container = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const countEl = document.getElementById('cart-count');
  if (countEl) countEl.textContent = cart.totalQuantity || 0;
  if (totalEl) totalEl.textContent = formatPrice(cart.subtotal);
  if (!container) return;

  if (!cart.items || cart.items.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <i class="fa-solid fa-bag-shopping text-3xl mb-3 opacity-40"></i>
        <p>Giỏ hàng trống</p>
      </div>`;
    return;
  }

  container.innerHTML = cart.items
    .map(
      (item) => `
    <div class="flex gap-4 border-b border-gray-800 pb-4">
      <img src="${escapeHtml(item.image || '')}" alt="${escapeHtml(item.name)}"
           class="w-20 h-20 object-cover rounded border border-gray-700"
           onerror="this.src='https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=200&q=80'">
      <div class="flex-1 min-w-0">
        <h4 class="font-medium text-sm truncate">${escapeHtml(item.name)}</h4>
        <p class="text-xs text-gray-500 mt-0.5">${escapeHtml(item.volume || '')} · ${formatPrice(item.unitPrice)}</p>
        <div class="flex items-center gap-3 mt-2">
          <button onclick="updateCartItem(${item.itemId}, ${item.quantity - 1})"
                  class="w-7 h-7 border border-gray-700 rounded text-xs hover:border-gold">−</button>
          <span class="text-sm w-6 text-center">${item.quantity}</span>
          <button onclick="updateCartItem(${item.itemId}, ${item.quantity + 1})"
                  class="w-7 h-7 border border-gray-700 rounded text-xs hover:border-gold">+</button>
          <button onclick="removeCartItem(${item.itemId})"
                  class="ml-auto text-xs text-gray-500 hover:text-red-400">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
      <div class="text-sm font-semibold text-gold whitespace-nowrap">${formatPrice(item.lineTotal)}</div>
    </div>`
    )
    .join('');
}

async function updateCartItem(itemId, quantity) {
  if (quantity < 1) return removeCartItem(itemId);
  try {
    const cart = await api(`/api/cart/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
    updateCartUI(cart);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeCartItem(itemId) {
  try {
    const cart = await api(`/api/cart/items/${itemId}`, { method: 'DELETE' });
    updateCartUI(cart);
    showToast('Đã xóa sản phẩm', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function refreshCartBadge() {
  try {
    const cart = await api('/api/cart');
    const countEl = document.getElementById('cart-count');
    if (countEl) countEl.textContent = cart.totalQuantity || 0;
  } catch {
    /* ignore */
  }
}

function checkout() {
  if (!requireLogin('checkout.html')) return;
  window.location.href = 'checkout.html';
}
