/**
 * api.js – Helper gọi Spring Boot API
 * Base URL: http://localhost:8080
 */
const API_BASE = 'http://localhost:8080';

const TOKEN_KEY = 'parfumerie_token';
const USER_KEY = 'parfumerie_user';

/* ========== Token & User ========== */
function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

function saveAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function isLoggedIn() {
  return !!getToken();
}

/* ========== Fetch wrapper ========== */
async function api(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    // Token hết hạn / không hợp lệ → xóa để user đăng nhập lại được
    if (res.status === 401 && token) {
      clearAuth();
      if (typeof updateHeaderAuth === 'function') {
        try { updateHeaderAuth(); } catch (_) {}
      }
    }

    const message =
      (data && data.message) ||
      (typeof data === 'string' ? data : null) ||
      `Lỗi ${res.status}`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

/* ========== Format helpers ========== */
function formatPrice(value) {
  if (value == null) return '0 đ';
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return n.toLocaleString('vi-VN') + ' đ';
}

function genderLabel(g) {
  if (g === 'NAM') return 'Nam';
  if (g === 'NU') return 'Nữ';
  if (g === 'UNISEX') return 'Unisex';
  return g || '';
}

function orderStatusLabel(s) {
  const map = {
    PENDING: 'Chờ xác nhận',
    CONFIRMED: 'Đã xác nhận',
    SHIPPING: 'Đang giao',
    DELIVERED: 'Đã giao',
    CANCELLED: 'Đã hủy',
  };
  return map[s] || s || '';
}

function paymentStatusLabel(s) {
  const map = { UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán', REFUNDED: 'Đã hoàn tiền' };
  return map[s] || s || '';
}

function showToast(message, type = 'info') {
  let el = document.getElementById('app-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'app-toast';
    el.style.cssText =
      'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);' +
      'z-index:9999;padding:12px 24px;border-radius:8px;font-size:14px;' +
      'font-weight:500;box-shadow:0 8px 24px rgba(0,0,0,.4);transition:opacity .3s;' +
      'max-width:90%;text-align:center;';
    document.body.appendChild(el);
  }
  const colors = {
    success: { bg: '#1a3a2a', color: '#4ade80', border: '#22c55e' },
    error: { bg: '#3a1a1a', color: '#f87171', border: '#ef4444' },
    info: { bg: '#1a1a2e', color: '#C5A059', border: '#C5A059' },
  };
  const c = colors[type] || colors.info;
  el.style.background = c.bg;
  el.style.color = c.color;
  el.style.border = `1px solid ${c.border}`;
  el.textContent = message;
  el.style.opacity = '1';
  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    el.style.opacity = '0';
  }, 3200);
}

function requireLogin(redirectTo) {
  if (!isLoggedIn()) {
    showToast('Vui lòng đăng nhập để tiếp tục', 'error');
    setTimeout(() => {
      window.location.href =
        'auth.html?redirect=' + encodeURIComponent(toRelativePage(redirectTo || window.location.href));
    }, 800);
    return false;
  }
  return true;
}

/* ========== Header auth UI ========== */
function updateHeaderAuth() {
  const user = getUser();
  const loginLink = document.getElementById('auth-link');
  const userMenu = document.getElementById('user-menu');
  const userNameEl = document.getElementById('user-name');
  const adminLink = document.getElementById('admin-link');

  if (loginLink) {
    if (user) {
      loginLink.classList.add('hidden');
      if (userMenu) {
        userMenu.classList.remove('hidden');
        if (userNameEl) userNameEl.textContent = user.fullName || user.email;
      }
      if (adminLink) {
        if (user.role === 'ADMIN') adminLink.classList.remove('hidden');
        else adminLink.classList.add('hidden');
      }
    } else {
      loginLink.classList.remove('hidden');
      if (userMenu) userMenu.classList.add('hidden');
      if (adminLink) adminLink.classList.add('hidden');
    }
  }
}

function logout() {
  clearAuth();
  showToast('Đã đăng xuất', 'success');
  setTimeout(() => (window.location.href = 'index.html'), 600);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ========== Redirect an toàn & tiện ích dùng chung ========== */

/** "http://host/product-detail.html?id=5#x" -> "product-detail.html?id=5". Khác origin -> "index.html". */
function toRelativePage(url) {
  try {
    const u = new URL(url, window.location.href);
    if (u.origin !== window.location.origin) return 'index.html';
    return (u.pathname.split('/').pop() || 'index.html') + u.search;
  } catch {
    return 'index.html';
  }
}

/** Chỉ chấp nhận tên trang .html cùng thư mục (chặn chuyển hướng ra trang lạ). */
function safeRedirectTarget(raw) {
  return raw && /^[A-Za-z0-9_-]+\.html(\?[A-Za-z0-9_=&%.-]*)?$/.test(raw) ? raw : 'index.html';
}

/** Phần trăm giảm giá (0 nếu không giảm). */
function discountPercent(p) {
  const original = Number(p.originalPrice);
  const price = Number(p.price);
  return original > price && price > 0 ? Math.round((1 - price / original) * 100) : 0;
}
