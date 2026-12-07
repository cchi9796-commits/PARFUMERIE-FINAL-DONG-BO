/**
 * product-detail.js – Chi tiết sản phẩm + biến thể dung tích
 */
document.addEventListener('DOMContentLoaded', () => {
  updateHeaderAuth();
  setupMobileMenu();
  setupCartDrawer();
  loadProductDetail();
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
      if (!requireLogin(window.location.href)) return;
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
  document.getElementById('cart-drawer')?.classList.add('hidden');
}

function getProductId() {
  return new URLSearchParams(window.location.search).get('id');
}

async function loadProductDetail() {
  const id = getProductId();
  if (!id) {
    showError('Không tìm thấy sản phẩm');
    return;
  }
  try {
    const p = await api(`/api/products/${id}`);
    renderProduct(p);
    loadVolumeVariants(p);
    loadRelated(p);
  } catch (err) {
    showError(err.message || 'Không tải được sản phẩm');
  }
}

function showError(msg) {
  const main = document.getElementById('product-main');
  if (main) {
    main.innerHTML = `
      <div class="text-center py-24">
        <p class="text-red-400 text-lg mb-4">${escapeHtml(msg)}</p>
        <a href="index.html" class="text-gold underline">← Về trang chủ</a>
      </div>`;
  }
}

function renderProduct(p) {
  document.title = `${p.name} – PARFUMERIE`;

  const images = p.images?.length ? p.images : [p.primaryImage].filter(Boolean);
  if (!images.length) {
    images.push('https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=900&q=80');
  }

  const mainImg = document.getElementById('main-product-img');
  if (mainImg) {
    mainImg.src = images[0];
    mainImg.alt = p.name;
  }

  const thumbs = document.getElementById('product-thumbs');
  if (thumbs) {
    thumbs.innerHTML = images
      .map(
        (url, i) => `
      <button onclick="changeImage(this)" data-src="${escapeHtml(url)}"
              class="border-2 ${i === 0 ? 'border-gold' : 'border-transparent hover:border-gold/60'} rounded overflow-hidden h-24 focus:outline-none transition-colors thumbnail-btn">
        <img src="${escapeHtml(url)}" class="w-full h-full object-cover" onerror="this.parentElement.style.display='none'">
      </button>`
      )
      .join('');
  }

  setText('product-name', p.name);
  setText(
    'product-gender-notes',
    `${genderLabel(p.gender)}${p.fragranceNotes ? ' • ' + p.fragranceNotes : ''}${p.concentration ? ' (' + p.concentration + ')' : ''}`
  );
  setText('product-price', formatPrice(p.price));
  setText('product-original-price', p.originalPrice && p.originalPrice > p.price ? formatPrice(p.originalPrice) : '');
  const pct = discountPercent(p);
  const discountEl = document.getElementById('product-discount');
  if (discountEl) {
    discountEl.textContent = pct ? `-${pct}%` : '';
    discountEl.classList.toggle('hidden', !pct);
  }
  setText('product-volume', p.volume || '');
  setText('product-stock', p.stock > 0 ? `Còn ${p.stock} sản phẩm` : 'Hết hàng');
  setText('product-description', p.description || 'Chưa có mô tả.');
  setText('product-brand', p.brandName || '');
  setText('product-sku', p.sku || '');


  const addBtn = document.getElementById('btn-add-cart');
  if (addBtn) {
    addBtn.onclick = () => {
      const qty = parseInt(document.getElementById('qty-input')?.value || '1', 10);
      addToCartFromDetail(p.id, qty);
    };
    if (p.stock <= 0) {
      addBtn.disabled = true;
      addBtn.textContent = 'Hết hàng';
      addBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
      addBtn.disabled = false;
      addBtn.textContent = 'Thêm Vào Giỏ';
      addBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
  }

  const buyBtn = document.getElementById('btn-buy-now');
  if (buyBtn) {
    buyBtn.onclick = () => {
      const qty = parseInt(document.getElementById('qty-input')?.value || '1', 10);
      buyNow(p.id, qty);
    };
    buyBtn.disabled = p.stock <= 0;
    buyBtn.classList.toggle('opacity-50', p.stock <= 0);
    buyBtn.classList.toggle('cursor-not-allowed', p.stock <= 0);
  }
}

/** "Mua ngay": thêm vào giỏ rồi chuyển thẳng sang trang thanh toán. */
async function buyNow(productId, quantity) {
  if (!requireLogin(window.location.href)) return;
  try {
    await api('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
    window.location.href = 'checkout.html';
  } catch (err) {
    showToast(err.message || 'Không thể đặt hàng', 'error');
  }
}

/** Sản phẩm liên quan: cùng thương hiệu trước, thiếu thì bổ sung cùng giới tính, rồi mới nhất. */
async function loadRelated(p) {
  const section = document.getElementById('related-section');
  const grid = document.getElementById('related-grid');
  if (!section || !grid) return;
  try {
    const picked = new Map();
    const add = (list) =>
      (list || []).forEach((x) => {
        // bỏ chính nó và các dung tích khác của cùng nước hoa (đã có nút chọn dung tích)
        if (x.id !== p.id && x.name !== p.name && picked.size < 4 && !picked.has(x.id)) picked.set(x.id, x);
      });

    if (p.brandId) add((await api(`/api/products?brandId=${p.brandId}&size=8`)).content);
    if (picked.size < 4 && p.gender) add((await api(`/api/products?gender=${p.gender}&size=12`)).content);
    if (picked.size < 4) add((await api('/api/products?size=12')).content);
    if (!picked.size) return;

    grid.innerHTML = [...picked.values()].map(relatedCard).join('');
    section.classList.remove('hidden');
  } catch {
    /* không có sản phẩm liên quan thì thôi */
  }
}

function relatedCard(x) {
  const multi = x.variants && x.variants.length > 1;
  const pct = multi ? 0 : discountPercent(x);
  const priceText = multi
    ? 'Từ ' + formatPrice(Math.min(...x.variants.map((v) => Number(v.price))))
    : formatPrice(x.price);
  const img = escapeHtml(x.primaryImage || (x.images && x.images[0]) || '');
  return `
    <a href="product-detail.html?id=${x.id}" class="group bg-cardBg border border-gray-800 rounded overflow-hidden hover:border-gold/50 transition block">
      <div class="relative h-48 bg-black/40 overflow-hidden">
        ${pct ? `<span class="absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5">-${pct}%</span>` : ''}
        <img src="${img}" alt="${escapeHtml(x.name)}" loading="lazy"
             class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
             onerror="this.style.display='none'">
      </div>
      <div class="p-4">
        <p class="text-[11px] text-gray-500 uppercase tracking-wider mb-1">${escapeHtml(x.brandName || '')}${!multi && x.volume ? ' • ' + escapeHtml(x.volume) : ''}</p>
        <h3 class="font-serif font-bold text-sm leading-snug mb-2 group-hover:text-gold transition-colors line-clamp-2">${escapeHtml(x.name)}</h3>
        <p class="font-serif text-gold font-bold text-sm">${priceText}</p>
      </div>
    </a>`;
}

/** Nút chọn dung tích: danh sách dung tích (cùng tên) do backend trả sẵn trong p.variants. */
function loadVolumeVariants(current) {
  const container = document.getElementById('volume-variants');
  if (!container) return;

  const vols = current.variants || [];
  if (vols.length <= 1) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <p class="text-xs uppercase tracking-wider text-gray-400 mb-2">Chọn dung tích</p>
    <div class="flex flex-wrap gap-2">
      ${vols
        .map((v) => {
          const active = v.id === current.id;
          const out = v.stock <= 0;
          return `
        <a href="product-detail.html?id=${v.id}"
           class="px-4 py-2 border text-sm rounded transition
                  ${active ? 'border-gold bg-gold/10 text-gold' : 'border-gray-700 text-gray-300 hover:border-gold'}
                  ${out ? 'opacity-60' : ''}">
          ${escapeHtml(v.volume || '?')}
          <span class="text-xs text-gray-500 ml-1">${formatPrice(v.price)}${out ? ' · Hết hàng' : ''}</span>
        </a>`;
        })
        .join('')}
    </div>`;
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text || '';
}

function changeImage(btn) {
  const src = btn.dataset.src;
  const main = document.getElementById('main-product-img');
  if (main && src) main.src = src;
  document.querySelectorAll('.thumbnail-btn').forEach((b) => {
    b.classList.remove('border-gold');
    b.classList.add('border-transparent');
  });
  btn.classList.remove('border-transparent');
  btn.classList.add('border-gold');
}

function changeQty(delta) {
  const input = document.getElementById('qty-input');
  if (!input) return;
  let v = parseInt(input.value || '1', 10) + delta;
  if (v < 1) v = 1;
  if (v > 99) v = 99;
  input.value = v;
}

async function addToCartFromDetail(productId, quantity) {
  if (!requireLogin(window.location.href)) return;
  try {
    const cart = await api('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
    const countEl = document.getElementById('cart-count');
    if (countEl) countEl.textContent = cart.totalQuantity || 0;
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
    updateCartUI(await api('/api/cart'));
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
  if (!cart.items?.length) {
    container.innerHTML = `<div class="text-center py-12 text-gray-500"><i class="fa-solid fa-bag-shopping text-3xl mb-3 opacity-40"></i><p>Giỏ hàng trống</p></div>`;
    return;
  }
  container.innerHTML = cart.items
    .map(
      (item) => `
    <div class="flex gap-4 border-b border-gray-800 pb-4">
      <img src="${escapeHtml(item.image || '')}" class="w-20 h-20 object-cover rounded border border-gray-700"
           onerror="this.src='https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=200&q=80'">
      <div class="flex-1 min-w-0">
        <h4 class="font-medium text-sm truncate">${escapeHtml(item.name)}</h4>
        <p class="text-xs text-gray-500 mt-0.5">${escapeHtml(item.volume || '')} · ${formatPrice(item.unitPrice)}</p>
        <div class="flex items-center gap-3 mt-2">
          <button onclick="updateCartItem(${item.itemId}, ${item.quantity - 1})" class="w-7 h-7 border border-gray-700 rounded text-xs hover:border-gold">−</button>
          <span class="text-sm w-6 text-center">${item.quantity}</span>
          <button onclick="updateCartItem(${item.itemId}, ${item.quantity + 1})" class="w-7 h-7 border border-gray-700 rounded text-xs hover:border-gold">+</button>
          <button onclick="removeCartItem(${item.itemId})" class="ml-auto text-xs text-gray-500 hover:text-red-400"><i class="fa-solid fa-trash"></i></button>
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
    updateCartUI(await api(`/api/cart/items/${itemId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }));
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeCartItem(itemId) {
  try {
    updateCartUI(await api(`/api/cart/items/${itemId}`, { method: 'DELETE' }));
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function refreshCartBadge() {
  try {
    const cart = await api('/api/cart');
    const el = document.getElementById('cart-count');
    if (el) el.textContent = cart.totalQuantity || 0;
  } catch { /* ignore */ }
}

function checkout() {
  if (!requireLogin('checkout.html')) return;
  window.location.href = 'checkout.html';
}
