document.addEventListener('DOMContentLoaded', () => {
  if (!requireLogin('orders.html')) return;
  loadOrders();
});

async function loadOrders() {
  const list = document.getElementById('orders-list');
  try {
    const orders = await api('/api/orders');
    if (!orders || orders.length === 0) {
      list.innerHTML = `
        <div class="text-center py-16 text-gray-500">
          <i class="fa-solid fa-box-open text-3xl mb-3 opacity-40"></i>
          <p>Bạn chưa có đơn hàng nào.</p>
          <a href="index.html#products" class="text-gold text-sm mt-4 inline-block hover:underline">Mua sắm ngay</a>
        </div>`;
      return;
    }

    list.innerHTML = orders
      .map(
        (o) => `
      <div class="bg-cardBg border border-gray-800 rounded-lg p-5 hover:border-gold/40 transition cursor-pointer"
           onclick="showDetail(${o.id})">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-semibold text-gold">${escapeHtml(o.orderCode || '#' + o.id)}</p>
            <p class="text-xs text-gray-500 mt-1">${formatDate(o.createdAt)}</p>
          </div>
          <div class="text-right">
            <p class="font-serif font-bold">${formatPrice(o.totalAmount)}</p>
            <p class="text-xs mt-1 ${statusColor(o.status)}">${orderStatusLabel(o.status)}</p>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
          <span>${o.paymentMethod === 'COD' ? 'COD' : 'Chuyển khoản'}</span>
          <span>·</span>
          <span>${paymentStatusLabel(o.paymentStatus)}</span>
          <span>·</span>
          <span>${(o.items || []).length} sản phẩm</span>
        </div>
      </div>`
      )
      .join('');
  } catch (err) {
    list.innerHTML = `<p class="text-red-400 text-center py-12">${escapeHtml(err.message)}</p>`;
  }
}

async function showDetail(id) {
  document.getElementById('orders-list').classList.add('hidden');
  const detail = document.getElementById('order-detail');
  const content = document.getElementById('detail-content');
  detail.classList.remove('hidden');
  content.innerHTML = '<p class="text-gray-500">Đang tải...</p>';

  try {
    const o = await api(`/api/orders/${id}`);
    const canCancel = o.status === 'PENDING'; // backend chỉ cho khách hủy đơn đang chờ xác nhận

    content.innerHTML = `
      <div class="flex flex-wrap justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h2 class="font-serif text-xl font-bold text-gold">${escapeHtml(o.orderCode || '#' + o.id)}</h2>
          <p class="text-xs text-gray-500 mt-1">${formatDate(o.createdAt)}</p>
        </div>
        <div class="text-right">
          <span class="inline-block px-3 py-1 rounded text-xs font-semibold ${statusBadge(o.status)}">${orderStatusLabel(o.status)}</span>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-4 text-sm">
        <div>
          <p class="text-gray-500 text-xs uppercase mb-1">Người nhận</p>
          <p>${escapeHtml(o.recipientName)}</p>
          <p class="text-gray-400">${escapeHtml(o.recipientPhone)}</p>
          <p class="text-gray-400 mt-1">${escapeHtml(o.shippingAddress)}</p>
        </div>
        <div>
          <p class="text-gray-500 text-xs uppercase mb-1">Thanh toán</p>
          <p>${o.paymentMethod === 'COD' ? 'COD – Thanh toán khi nhận hàng' : 'Chuyển khoản ngân hàng'}</p>
          <p class="text-gray-400">${paymentStatusLabel(o.paymentStatus)}</p>
          ${o.note ? `<p class="text-gray-500 mt-2 text-xs">Ghi chú: ${escapeHtml(o.note)}</p>` : ''}
        </div>
      </div>

      <div>
        <p class="text-gray-500 text-xs uppercase mb-2">Sản phẩm</p>
        <div class="space-y-3">
          ${(o.items || [])
            .map(
              (it) => `
            <div class="flex gap-3 items-center">
              <img src="${escapeHtml(it.productImage || '')}" class="w-14 h-14 object-cover rounded border border-gray-700"
                   onerror="this.src='https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=100&q=80'">
              <div class="flex-1 min-w-0">
                <p class="text-sm truncate">${escapeHtml(it.productName)}</p>
                <p class="text-xs text-gray-500">x${it.quantity} · ${formatPrice(it.unitPrice)}</p>
              </div>
              <p class="text-sm font-semibold text-gold">${formatPrice(it.subtotal)}</p>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="border-t border-gray-800 pt-4 space-y-1 text-sm">
        <div class="flex justify-between"><span class="text-gray-400">Tạm tính</span><span>${formatPrice(o.subtotal)}</span></div>
        <div class="flex justify-between"><span class="text-gray-400">Phí ship</span><span>${formatPrice(o.shippingFee)}</span></div>
        <div class="flex justify-between font-semibold text-base pt-2">
          <span>Tổng cộng</span><span class="text-gold font-serif">${formatPrice(o.totalAmount)}</span>
        </div>
      </div>

      ${
        o.bankTransfer
          ? `
      <div class="bg-darkBg rounded-lg p-4 text-sm">
        <p class="text-gold font-semibold mb-2">Thông tin chuyển khoản</p>
        <p>Ngân hàng: <strong>${escapeHtml(o.bankTransfer.bankName)}</strong></p>
        <p>STK: <strong>${escapeHtml(o.bankTransfer.accountNo)}</strong></p>
        <p>Chủ TK: <strong>${escapeHtml(o.bankTransfer.accountName)}</strong></p>
        <p>Nội dung: <strong class="text-yellow-300">${escapeHtml(o.bankTransfer.transferContent)}</strong></p>
        <p>Số tiền: <strong class="text-gold">${formatPrice(o.bankTransfer.amount)}</strong></p>
        ${o.bankTransfer.qrUrl ? `<img src="${escapeHtml(o.bankTransfer.qrUrl)}" alt="QR" class="mt-3 w-40 h-40 bg-white rounded p-1">` : ''}
      </div>`
          : ''
      }

      ${
        o.history && o.history.length
          ? `
      <div>
        <p class="text-gray-500 text-xs uppercase mb-2">Lịch sử trạng thái</p>
        <ul class="space-y-2 text-sm">
          ${o.history
            .map(
              (h) => `
            <li class="flex gap-3 text-gray-400">
              <span class="text-xs w-36 shrink-0">${formatDate(h.changedAt)}</span>
              <span>${escapeHtml(h.oldStatus || '—')} → <strong class="text-gray-200">${orderStatusLabel(h.newStatus)}</strong>
              ${h.note ? ` <span class="text-xs">(${escapeHtml(h.note)})</span>` : ''}</span>
            </li>`
            )
            .join('')}
        </ul>
      </div>`
          : ''
      }

      ${
        canCancel
          ? `<button onclick="cancelOrder(${o.id})"
               class="w-full sm:w-auto border border-red-700 text-red-400 hover:bg-red-900/30 px-6 py-2.5 text-sm rounded transition">
               Hủy đơn hàng
             </button>`
          : ''
      }
    `;
  } catch (err) {
    content.innerHTML = `<p class="text-red-400">${escapeHtml(err.message)}</p>`;
  }
}

function showList() {
  document.getElementById('order-detail').classList.add('hidden');
  document.getElementById('orders-list').classList.remove('hidden');
  loadOrders();
}

async function cancelOrder(id) {
  if (!confirm('Bạn chắc chắn muốn hủy đơn hàng này?')) return;
  try {
    await api(`/api/orders/${id}/cancel`, { method: 'PUT' });
    showToast('Đã hủy đơn hàng', 'success');
    showDetail(id);
  } catch (err) {
    showToast(err.message || 'Không thể hủy đơn', 'error');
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

function statusColor(s) {
  const map = {
    PENDING: 'text-yellow-400',
    CONFIRMED: 'text-blue-400',
    SHIPPING: 'text-cyan-400',
    DELIVERED: 'text-green-400',
    CANCELLED: 'text-red-400',
  };
  return map[s] || 'text-gray-400';
}

function statusBadge(s) {
  const map = {
    PENDING: 'bg-yellow-900/40 text-yellow-300',
    CONFIRMED: 'bg-blue-900/40 text-blue-300',
    SHIPPING: 'bg-cyan-900/40 text-cyan-300',
    DELIVERED: 'bg-green-900/40 text-green-300',
    CANCELLED: 'bg-red-900/40 text-red-300',
  };
  return map[s] || 'bg-gray-800 text-gray-300';
}
