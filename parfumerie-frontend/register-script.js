/**
 * register-script.js – Đăng ký tài khoản
 */
document.addEventListener('DOMContentLoaded', async () => {
  if (isLoggedIn()) {
    try {
      await api('/api/users/me');
      window.location.href = 'index.html';
      return;
    } catch {
      // token expired, stay
    }
  }

  const form = document.getElementById('register-form');
  if (form) form.addEventListener('submit', handleRegister);
});

async function handleRegister(e) {
  e.preventDefault();

  const fullName = document.getElementById('reg-name')?.value?.trim();
  const email = document.getElementById('reg-email')?.value?.trim();
  const phone = document.getElementById('reg-phone')?.value?.trim() || null;
  const password = document.getElementById('reg-password')?.value;
  const confirm = document.getElementById('reg-confirm')?.value;

  if (!fullName || !email || !password) {
    showToast('Vui lòng điền đầy đủ thông tin bắt buộc', 'error');
    return;
  }
  if (password.length < 6) {
    showToast('Mật khẩu phải có ít nhất 6 ký tự', 'error');
    return;
  }
  if (confirm !== undefined && password !== confirm) {
    showToast('Mật khẩu xác nhận không khớp', 'error');
    return;
  }

  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn?.textContent;
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Đang tạo tài khoản...';
  }

  try {
    const body = { fullName, email, password };
    if (phone) body.phone = phone;

    const res = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    saveAuth(res.token, res.user);
    showToast('Đăng ký thành công!', 'success');
    setTimeout(() => (window.location.href = 'index.html'), 800);
  } catch (err) {
    let msg = err.message || 'Đăng ký thất bại';
    if (err.data?.errors) msg = Object.values(err.data.errors).join('. ');
    showToast(msg, 'error');
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }
}
