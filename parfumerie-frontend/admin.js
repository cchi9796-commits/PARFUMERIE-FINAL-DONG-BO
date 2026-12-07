let ordersPage = 0;
let productsPage = 0;

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireLogin('admin.html')) return;

  // Verify admin role
  try {
    const user = await api('/api/users/me');
    if (user.role !== 'ADMIN') {
      showToast('Bạn không có quyền truy cập trang quản trị', 'error');
      setTimeout(() => (window.location.href = 'index.html'), 1000);
      return;
    }
    saveAuth(getToken(), user);
  } catch (err) {
    if (err.status === 401) {
      setTimeout(() => (window.location.href = 'auth.html?redirect=admin.html'), 800);
    }
    return;
  }

  loadFormOptions();
  switchTab('dashboard');

  document.getElementById('product-form')?.addEventListener('submit', saveProduct);
});

/** Đổ danh sách danh mục và thương hiệu vào 2 ô chọn trong form sản phẩm. */
async function loadFormOptions() {
  try {
    const [cats, brands] = await Promise.all([api('/api/categories'), api('/api/brands')]);
    const fill = (id, list) => {
      document.getElementById(id).innerHTML = list
        .map((x) => `<option value="${x.id}">${escapeHtml(x.name)}</option>`)
        .join('');
    };
    fill('pf-categoryId', cats);
    fill('pf-brandId', brands);
  } catch (err) {
    showToast('Không tải được danh mục/thương hiệu: ' + err.message, 'error');
  }
}

const ADMIN_TABS = ['dashboard', 'orders', 'products'];

function switchTab(tab) {
  ADMIN_TABS.forEach((t) => {
    document.getElementById('panel-' + t).classList.toggle('hidden', t !== tab);
    document.getElementById('tab-' + t).className =
      'px-4 py-2 text-sm font-semibold rounded transition ' +
      (t === tab ? 'bg-gold text-black' : 'text-gray-400 hover:text-gold');
  });
  if (tab === 'dashboard') loadDashboard();
  else if (tab === 'orders') loadAdminOrders();
  else loadAdminProducts();
}

/* ========== Dashboard ========== */
const STATUS_BAR_COLOR = {
  PENDING: 'bg-yellow-500',
  CONFIRMED: 'bg-blue-500',
  SHIPPING: 'bg-purple-500',
  DELIVERED: 'bg-green-500',
  CANCELLED: 'bg-red-500',
};

/** "2026-12-07" -> "07/12" */
function shortDate(iso) {
  const [, m, d] = iso.split('-');
  return d + '/' + m;
}

function statCard(label, value, icon, onclick) {
  const tag = onclick ? 'button' : 'div';
  const extra = onclick ? ` onclick="${onclick}"` : '';
  const hover = onclick ? ' hover:border-gold cursor-pointer text-left' : '';
  return `
    <${tag}${extra} class="bg-cardBg border border-gray-800 rounded-lg p-4${hover} transition">
      <p class="text-xs text-gray-400 mb-1"><i class="fa-solid ${icon} text-gold mr-1"></i>${label}</p>
      <p class="text-xl font-semibold">${value}</p>
    </${tag}>`;
}

function goToPendingOrders() {
  document.getElementById('order-status-filter').value = 'PENDING';
  ordersPage = 0;
  switchTab('orders');
}

async function loadDashboard() {
  const days = document.getElementById('stats-days')?.value || '30';
  const cards = document.getElementById('dashboard-cards');
  try {
    const s = await api('/api/admin/stats?days=' + encodeURIComponent(days));

    cards.innerHTML =
      statCard('Tổng doanh thu', formatPrice(s.totalRevenue), 'fa-sack-dollar') +
      statCard(`Doanh thu ${s.days} ngày`, formatPrice(s.periodRevenue), 'fa-chart-line') +
      statCard('Tổng số đơn', s.totalOrders.toLocaleString('vi-VN'), 'fa-receipt') +
      statCard('Chờ xác nhận', s.pendingOrders.toLocaleString('vi-VN'), 'fa-hourglass-half', 'goToPendingOrders()') +
      statCard('Khách hàng', s.totalCustomers.toLocaleString('vi-VN'), 'fa-users') +
      statCard(
        'Sản phẩm đang bán',
        `${s.activeProducts.toLocaleString('vi-VN')} <span class="text-xs text-gray-500 font-normal">(${s.lowStockProducts} sắp hết)</span>`,
        'fa-box'
      );

    renderRevenueChart(s);
    renderStatusChart(s.ordersByStatus);
    renderTopProducts(s.topProducts);
    renderLowStock(s.lowStock);
  } catch (err) {
    cards.innerHTML = `<p class="col-span-full text-red-400 text-center py-8">${escapeHtml(err.message)}</p>`;
  }
}

function renderRevenueChart(s) {
  const max = Math.max(...s.daily.map((d) => parseFloat(d.revenue) || 0), 0);
  document.getElementById('chart-summary').textContent =
    `${s.periodOrders} đơn · ${formatPrice(s.periodRevenue)} trong ${s.days} ngày`;

  const bars = s.daily
    .map((d) => {
      const rev = parseFloat(d.revenue) || 0;
      const pct = max > 0 ? Math.max((rev / max) * 100, rev > 0 ? 3 : 0) : 0;
      const tip = `${shortDate(d.date)}: ${formatPrice(rev)} · ${d.orders} đơn`;
      return `<div class="flex-1 h-full flex items-end" title="${escapeHtml(tip)}">
        <div class="w-full rounded-t ${rev > 0 ? 'bg-gold' : 'bg-gray-800'}" style="height:${rev > 0 ? pct : 2}${rev > 0 ? '%' : 'px'}"></div>
      </div>`;
    })
    .join('');

  const first = s.daily[0] ? shortDate(s.daily[0].date) : '';
  const last = s.daily.length ? shortDate(s.daily[s.daily.length - 1].date) : '';
  document.getElementById('revenue-chart').innerHTML = `
    <div class="flex items-stretch gap-px h-40 border-b border-gray-800">${bars}</div>
    <div class="flex justify-between text-xs text-gray-500 mt-1"><span>${first}</span><span>${last}</span></div>
    ${max === 0 ? '<p class="text-sm text-gray-500 text-center mt-3">Chưa có doanh thu trong khoảng thời gian này.</p>' : ''}`;
}

function renderStatusChart(list) {
  const max = Math.max(...list.map((x) => x.count), 1);
  document.getElementById('status-chart').innerHTML = list
    .map(
      (x) => `
      <div>
        <div class="flex justify-between text-xs mb-1">
          <span>${escapeHtml(orderStatusLabel(x.status))}</span><span class="text-gray-400">${x.count}</span>
        </div>
        <div class="h-2 bg-gray-800 rounded"><div class="h-2 rounded ${STATUS_BAR_COLOR[x.status] || 'bg-gold'}" style="width:${(x.count / max) * 100}%"></div></div>
      </div>`
    )
    .join('');
}

function renderTopProducts(list) {
  const box = document.getElementById('top-products');
  if (!list.length) {
    box.innerHTML = '<p class="text-sm text-gray-500">Chưa có đơn hàng nào.</p>';
    return;
  }
  const max = Math.max(...list.map((x) => x.quantity), 1);
  box.innerHTML = list
    .map(
      (x, i) => `
      <div>
        <div class="flex justify-between gap-3 text-xs mb-1">
          <span class="truncate">${i + 1}. ${escapeHtml(x.name)}</span>
          <span class="text-gray-400 whitespace-nowrap">${x.quantity} chai · ${formatPrice(x.revenue)}</span>
        </div>
        <div class="h-2 bg-gray-800 rounded"><div class="h-2 rounded bg-gold" style="width:${(x.quantity / max) * 100}%"></div></div>
      </div>`
    )
    .join('');
}

function renderLowStock(list) {
  const box = document.getElementById('low-stock');
  if (!list.length) {
    box.innerHTML = '<p class="text-sm text-gray-500">Tất cả sản phẩm đang bán đều còn đủ hàng.</p>';
    return;
  }
  box.innerHTML =
    '<ul class="divide-y divide-gray-800 text-sm">' +
    list
      .map(
        (p) => `
      <li class="flex justify-between py-2">
        <span>${escapeHtml(p.name)}${p.volume ? ' · ' + escapeHtml(p.volume) : ''}</span>
        <span class="${p.stock === 0 ? 'text-red-400' : 'text-yellow-400'} font-semibold">${p.stock === 0 ? 'Hết hàng' : 'Còn ' + p.stock}</span>
      </li>`
      )
      .join('') +
    '</ul>';
}

/* ========== Orders ========== */
async function loadAdminOrders() {
  const container = document.getElementById('admin-orders');
  const status = document.getElementById('order-status-filter')?.value || '';
  const params = new URLSearchParams({ page: String(ordersPage), size: '10' });
  if (status) params.set('status', status);

  container.innerHTML = '<p class="text-gray-500 text-center py-8">Đang tải...</p>';
  try {
    const data = await api('/api/admin/orders?' + params.toString());
    const orders = data.content || [];

    document.getElementById('orders-page-info').textContent =
      `Trang ${data.page + 1}/${Math.max(data.totalPages, 1)} · ${data.totalElements} đơn`;

    const prev = document.getElementById('orders-prev');
    const next = document.getElementById('orders-next');
    if (prev) prev.classList.toggle('hidden', data.page <= 0);
    if (next) next.classList.toggle('hidden', data.page + 1 >= data.totalPages);

    if (orders.length === 0) {
      container.innerHTML = '<p class="text-gray-500 text-center py-8">Không có đơn hàng.</p>';
      return;
    }

    container.innerHTML = orders
      .map(
        (o) => `
      <div class="bg-cardBg border border-gray-800 rounded-lg p-4">
        <div class="flex flex-wrap justify-between gap-2 mb-2">
          <div>
            <span class="font-semibold text-gold">${escapeHtml(o.orderCode || '#' + o.id)}</span>
            <span class="text-xs text-gray-500 ml-2">${formatDate(o.createdAt)}</span>
          </div>
          <span class="text-sm font-serif font-bold">${formatPrice(o.totalAmount)}</span>
        </div>
        <p class="text-xs text-gray-400 mb-3">
          ${escapeHtml(o.recipientName)} · ${escapeHtml(o.recipientPhone)} ·
          ${o.paymentMethod === 'COD' ? 'COD' : 'CK'} · ${paymentStatusLabel(o.paymentStatus)}
        </p>
        <p class="text-xs text-gray-500 mb-2">Giao đến: ${escapeHtml(o.shippingAddress)}${o.note ? ' · Ghi chú: ' + escapeHtml(o.note) : ''}</p>
        <ul class="text-xs text-gray-300 mb-3 space-y-0.5 border-l border-gray-700 pl-3">
          ${(o.items || [])
            .map((it) => `<li>${escapeHtml(it.productName)} × ${it.quantity} · ${formatPrice(it.subtotal)}</li>`)
            .join('')}
        </ul>
        <div class="flex flex-wrap gap-2 items-center">
          <select id="status-${o.id}" class="bg-darkBg border border-gray-700 rounded px-2 py-1 text-xs">
            ${['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED']
              .map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${orderStatusLabel(s)}</option>`)
              .join('')}
          </select>
          <button onclick="updateOrderStatus(${o.id})" class="text-xs bg-gold text-black px-3 py-1 rounded font-semibold hover:bg-gold-light">
            Cập nhật TT
          </button>
          ${
            o.paymentMethod === 'BANK_TRANSFER' && o.paymentStatus === 'UNPAID'
              ? `<button onclick="confirmPayment(${o.id})" class="text-xs border border-green-600 text-green-400 px-3 py-1 rounded hover:bg-green-900/30">
                   Xác nhận đã nhận tiền
                 </button>`
              : ''
          }
        </div>
      </div>`
      )
      .join('');
  } catch (err) {
    container.innerHTML = `<p class="text-red-400 text-center py-8">${escapeHtml(err.message)}</p>`;
  }
}

async function updateOrderStatus(id) {
  const status = document.getElementById(`status-${id}`)?.value;
  if (!status) return;
  try {
    await api(`/api/admin/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    showToast('Đã cập nhật trạng thái', 'success');
    loadAdminOrders();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function confirmPayment(id) {
  try {
    await api(`/api/admin/orders/${id}/payment-status`, {
      method: 'PUT',
      body: JSON.stringify({ paymentStatus: 'PAID' }),
    });
    showToast('Đã xác nhận thanh toán', 'success');
    loadAdminOrders();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* ========== Products ========== */
async function loadAdminProducts() {
  const container = document.getElementById('admin-products');
  const keyword = document.getElementById('admin-product-keyword')?.value?.trim() || '';
  const status = document.getElementById('admin-product-status')?.value || '';
  const params = new URLSearchParams({ page: String(productsPage), size: '20' });
  if (keyword) params.set('keyword', keyword);
  if (status) params.set('status', status);

  container.innerHTML = '<p class="text-gray-500 text-center py-8">Đang tải...</p>';
  try {
    const data = await api('/api/admin/products?' + params.toString());
    const products = data.content || [];

    const info = document.getElementById('products-page-info');
    if (info) info.textContent = `Trang ${data.page + 1}/${Math.max(data.totalPages, 1)} · ${data.totalElements} sản phẩm`;
    document.getElementById('products-prev')?.classList.toggle('hidden', data.page <= 0);
    document.getElementById('products-next')?.classList.toggle('hidden', data.page + 1 >= data.totalPages);

    if (products.length === 0) {
      container.innerHTML = '<p class="text-gray-500 text-center py-8">Không có sản phẩm.</p>';
      return;
    }

    container.innerHTML = `
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-gray-500 border-b border-gray-800">
            <th class="py-2 pr-2">SKU</th>
            <th class="py-2 pr-2">Tên</th>
            <th class="py-2 pr-2">Giá</th>
            <th class="py-2 pr-2">Kho</th>
            <th class="py-2 pr-2">TT</th>
            <th class="py-2">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          ${products
            .map(
              (p) => `
            <tr class="border-b border-gray-800/60 hover:bg-cardBg/50">
              <td class="py-2.5 pr-2 text-xs text-gray-400">${escapeHtml(p.sku)}</td>
              <td class="py-2.5 pr-2">
                <span class="font-medium">${escapeHtml(p.name)}</span>
                <span class="text-xs text-gray-500 block">${escapeHtml(p.volume || '')} · ${genderLabel(p.gender)}</span>
              </td>
              <td class="py-2.5 pr-2 text-gold">${formatPrice(p.price)}</td>
              <td class="py-2.5 pr-2">${p.stock}</td>
              <td class="py-2.5 pr-2">
                <span class="text-xs ${p.status === 'ACTIVE' ? 'text-green-400' : 'text-red-400'}">${p.status}</span>
              </td>
              <td class="py-2.5 space-x-2 whitespace-nowrap">
                <button onclick='editProduct(${JSON.stringify(p).replace(/'/g, "&#39;")})'
                        class="text-xs text-gold hover:underline">Sửa</button>
                ${
                  p.status === 'ACTIVE'
                    ? `<button onclick="deleteProduct(${p.id})" class="text-xs text-red-400 hover:underline">Ngừng bán</button>`
                    : ''
                }
              </td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  } catch (err) {
    container.innerHTML = `<p class="text-red-400 text-center py-8">${escapeHtml(err.message)}</p>`;
  }
}

function openProductForm(product) {
  const modal = document.getElementById('product-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.getElementById('product-modal-title').textContent = product ? 'Sửa sản phẩm' : 'Thêm sản phẩm';

  document.getElementById('pf-id').value = product?.id || '';
  document.getElementById('pf-categoryId').value = product?.categoryId || 1;
  document.getElementById('pf-brandId').value = product?.brandId || 1;
  document.getElementById('pf-sku').value = product?.sku || '';
  document.getElementById('pf-name').value = product?.name || '';
  document.getElementById('pf-price').value = product?.price || '';
  document.getElementById('pf-originalPrice').value = product?.originalPrice || '';
  document.getElementById('pf-gender').value = product?.gender || 'NAM';
  document.getElementById('pf-volume').value = product?.volume || '';
  document.getElementById('pf-stock').value = product?.stock ?? 10;
  document.getElementById('pf-notes').value = product?.fragranceNotes || '';
  document.getElementById('pf-concentration').value = product?.concentration || '';
  document.getElementById('pf-description').value = product?.description || '';
  document.getElementById('pf-images').value = (product?.images || []).join('\n');
  document.getElementById('pf-featured').checked = !!product?.featured;
  document.getElementById('pf-status').value = product?.status || 'ACTIVE';
}

function closeProductForm() {
  const modal = document.getElementById('product-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function editProduct(p) {
  openProductForm(p);
}

async function saveProduct(e) {
  e.preventDefault();
  const id = document.getElementById('pf-id').value;
  const imageText = document.getElementById('pf-images').value.trim();
  const imageUrls = imageText
    ? imageText.split('\n').map((s) => s.trim()).filter(Boolean)
    : [];

  const body = {
    categoryId: Number(document.getElementById('pf-categoryId').value),
    brandId: Number(document.getElementById('pf-brandId').value),
    sku: document.getElementById('pf-sku').value.trim(),
    name: document.getElementById('pf-name').value.trim(),
    price: Number(document.getElementById('pf-price').value),
    originalPrice: document.getElementById('pf-originalPrice').value
      ? Number(document.getElementById('pf-originalPrice').value)
      : null,
    gender: document.getElementById('pf-gender').value,
    volume: document.getElementById('pf-volume').value.trim() || null,
    stock: Number(document.getElementById('pf-stock').value),
    fragranceNotes: document.getElementById('pf-notes').value.trim() || null,
    concentration: document.getElementById('pf-concentration').value.trim() || null,
    description: document.getElementById('pf-description').value.trim() || null,
    featured: document.getElementById('pf-featured').checked,
    status: document.getElementById('pf-status').value,
    imageUrls: imageUrls.length ? imageUrls : null,
  };

  try {
    if (id) {
      await api(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) });
      showToast('Đã cập nhật sản phẩm', 'success');
    } else {
      await api('/api/admin/products', { method: 'POST', body: JSON.stringify(body) });
      showToast('Đã thêm sản phẩm', 'success');
    }
    closeProductForm();
    loadAdminProducts();
  } catch (err) {
    let msg = err.message;
    if (err.data?.errors) msg = Object.values(err.data.errors).join('. ');
    showToast(msg, 'error');
  }
}

async function deleteProduct(id) {
  if (!confirm('Ngừng bán sản phẩm này?')) return;
  try {
    await api(`/api/admin/products/${id}`, { method: 'DELETE' });
    showToast('Đã ngừng bán sản phẩm', 'success');
    loadAdminProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN');
  } catch {
    return iso;
  }
}
