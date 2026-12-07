/**
 * auth-script.js – Đăng nhập
 * Không đá về trang chủ nếu token đã hết hạn.
 */
document.addEventListener('DOMContentLoaded', async () => {
  // Nếu còn token → kiểm tra còn hợp lệ không
  if (isLoggedIn()) {
    try {
      await api('/api/users/me');
      // Token còn sống → về trang chủ (hoặc redirect)
      const params = new URLSearchParams(window.location.search);
      window.location.href = safeRedirectTarget(params.get('redirect'));
      return;
    } catch {
      // Token hết hạn đã bị clearAuth trong api() → ở lại trang login
    }
  }

  const form = document.getElementById('login-form');
  if (form) {
    form.addEventListener('submit', handleLogin);
  }

  const toggleBtn = document.getElementById('toggle-password');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const input = document.getElementById('login-password');
      if (!input) return;
      const isPass = input.type === 'password';
      input.type = isPass ? 'text' : 'password';
      toggleBtn.innerHTML = isPass
        ? '<i class="fa-solid fa-eye-slash"></i>'
        : '<i class="fa-solid fa-eye"></i>';
    });
  }
});

async function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById('login-email')?.value?.trim();
  const password = document.getElementById('login-password')?.value;

  if (!email || !password) {
    showToast('Vui lòng nhập đầy đủ email và mật khẩu', 'error');
    return;
  }

  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn?.textContent;
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Đang đăng nhập...';
  }

  try {
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    saveAuth(res.token, res.user);
    showToast('Đăng nhập thành công!', 'success');

    const params = new URLSearchParams(window.location.search);
    const redirect = safeRedirectTarget(params.get('redirect'));
    setTimeout(() => {
      window.location.href = redirect;
    }, 700);
  } catch (err) {
    showToast(err.message || 'Email hoặc mật khẩu không đúng', 'error');
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }
}
