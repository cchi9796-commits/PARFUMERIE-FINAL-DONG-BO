/**
 * checkout.js – Luồng đặt hàng thật với Spring Boot API
 *
 * Flow:
 * 1. Load giỏ hàng → hiện danh sách + tổng tiền
 * 2. User điền thông tin nhận hàng + chọn COD / BANK_TRANSFER
 * 3. POST /api/orders
 * 4. Nếu BANK_TRANSFER → hiện QR VietQR từ response.bankTransfer
 * 5. Nếu COD → hiện thông báo thành công
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!isLoggedIn()) {
    showToast('Vui lòng đăng nhập để thanh toán', 'error');
    setTimeout(() => {
      window.location.href = 'auth.html?redirect=checkout.html';
    }, 800);
    return;
  }

  const user = getUser();
  if (user) {
    const nameInput = document.getElementById('recipient-name');
    const phoneInput = document.getElementById('recipient-phone');
    if (nameInput && user.fullName) nameInput.value = user.fullName;
    if (phoneInput && user.phone) phoneInput.value = user.phone;
  }

  loadCheckoutCart();

  document.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
    radio.addEventListener('change', updatePaymentHint);
  });

  const form = document.getElementById('checkout-form');
  if (form) form.addEventListener('submit', placeOrder);
});

let currentCart = null;

async function loadCheckoutCart() {
  const listEl = document.getElementById('order-items');
  const subtotalEl = document.getElementById('subtotal');
  const shippingEl = document.getElementById('shipping-fee');
  const totalEl = document.getElementById('total-amount');
  const emptyEl = document.getElementById('empty-cart-msg');
  const formSection = document.getElementById('checkout-form-section');

  try {
    currentCart = await api('/api/cart');

    if (!currentCart.items || currentCart.items.length === 0) {
      if (listEl) listEl.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (formSection) formSection.classList.add('hidden');
      return;
    }

    if (emptyEl) emptyEl.classList.add('hidden');
    if (formSection) formSection.classList.remove('hidden');

    if (listEl) {
      listEl.innerHTML = currentCart.items
        .map(
          (item) => `
        <div class="flex gap-3 py-3 border-b border-gray-800 last:border-0">
          <img src="${escapeHtml(item.image || '')}" alt=""
               class="w-16 h-16 object-cover rounded border border-gray-700"
               onerror="this.src='https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=150&q=80'">
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium truncate">${escapeHtml(item.name)}</p>
            <p class="text-xs text-gray-500">${escapeHtml(item.volume || '')} × ${item.quantity}</p>
          </div>
          <p class="text-sm font-semibold text-gold whitespace-nowrap">${formatPrice(item.lineTotal)}</p>
        </div>`
        )
        .join('');
    }

    // Phí ship và tổng tiền do backend tính (cấu hình trong application.properties)
    const subtotal = parseFloat(currentCart.subtotal) || 0;
    const shipping = parseFloat(currentCart.shippingFee) || 0;
    const total = parseFloat(currentCart.total) || subtotal + shipping;

    if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
    if (shippingEl) {
      shippingEl.textContent = shipping === 0 ? 'Miễn phí' : formatPrice(shipping);
    }
    if (totalEl) totalEl.textContent = formatPrice(total);
  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `<p class="text-red-400 text-sm py-4">${escapeHtml(err.message)}</p>`;
    }
  }
}

function updatePaymentHint() {
  const method = document.querySelector('input[name="paymentMethod"]:checked')?.value;
  const hint = document.getElementById('payment-hint');
  if (!hint) return;
  if (method === 'BANK_TRANSFER') {
    hint.textContent = 'Sau khi đặt hàng bạn sẽ nhận mã QR VietQR để chuyển khoản đúng số tiền.';
  } else {
    hint.textContent = 'Thanh toán khi nhận hàng (COD). Bạn sẽ trả tiền cho shipper.';
  }
}

async function placeOrder(e) {
  e.preventDefault();

  const recipientName = document.getElementById('recipient-name')?.value?.trim();
  const recipientPhone = document.getElementById('recipient-phone')?.value?.trim();
  const shippingAddress = document.getElementById('shipping-address')?.value?.trim();
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;
  const note = document.getElementById('order-note')?.value?.trim() || null;

  if (!recipientName || !recipientPhone || !shippingAddress || !paymentMethod) {
    showToast('Vui lòng điền đầy đủ thông tin bắt buộc', 'error');
    return;
  }

  // Validate phone roughly
  if (!/^(0|\+84)\d{9,10}$/.test(recipientPhone)) {
    showToast('Số điện thoại không hợp lệ (ví dụ: 0901234567)', 'error');
    return;
  }

  const btn = document.getElementById('btn-place-order');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Đang xử lý...';
  }

  try {
    const order = await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        recipientName,
        recipientPhone,
        shippingAddress,
        paymentMethod,
        note,
      }),
    });

    // Thành công → ẩn form, hiện kết quả
    showOrderSuccess(order);
  } catch (err) {
    let msg = err.message || 'Đặt hàng thất bại';
    if (err.data && err.data.errors) {
      msg = Object.values(err.data.errors).join('. ');
    }
    showToast(msg, 'error');
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Đặt hàng';
    }
  }
}

function showOrderSuccess(order) {
  const formSection = document.getElementById('checkout-form-section');
  const successSection = document.getElementById('order-success');
  if (formSection) formSection.classList.add('hidden');
  if (successSection) successSection.classList.remove('hidden');

  // Thông tin đơn
  setText('success-order-code', order.orderCode || '#' + order.id);
  setText('success-total', formatPrice(order.totalAmount));
  setText('success-status', order.status || 'PENDING');
  setText('success-payment', order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng (COD)' : 'Chuyển khoản ngân hàng');

  // BANK_TRANSFER → hiện QR
  const qrBox = document.getElementById('qr-section');
  if (order.paymentMethod === 'BANK_TRANSFER' && order.bankTransfer) {
    if (qrBox) qrBox.classList.remove('hidden');
    const bt = order.bankTransfer;

    const qrImg = document.getElementById('qr-image');
    if (qrImg && bt.qrUrl) {
      qrImg.src = bt.qrUrl;
      qrImg.alt = 'QR thanh toán ' + (order.orderCode || '');
    }

    setText('bank-name', bt.bankName || 'MB Bank');
    setText('bank-account', bt.accountNo || '');
    setText('bank-account-name', bt.accountName || '');
    setText('bank-content', bt.transferContent || order.orderCode || '');
    setText('bank-amount', formatPrice(bt.amount || order.totalAmount));
  } else {
    if (qrBox) qrBox.classList.add('hidden');
  }

  // COD message
  const codMsg = document.getElementById('cod-message');
  if (codMsg) {
    if (order.paymentMethod === 'COD') {
      codMsg.classList.remove('hidden');
    } else {
      codMsg.classList.add('hidden');
    }
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text || '';
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
