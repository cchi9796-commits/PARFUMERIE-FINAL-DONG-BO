document.addEventListener('DOMContentLoaded', async () => {
  if (!requireLogin('account.html')) return;

  try {
    const user = await api('/api/users/me');
    saveAuth(getToken(), user); // refresh cached user
    document.getElementById('profile-name').value = user.fullName || '';
    document.getElementById('profile-email').value = user.email || '';
    document.getElementById('profile-phone').value = user.phone || '';
  } catch (err) {
    showToast(err.message || 'Không tải được thông tin', 'error');
    if (err.status === 401) {
      setTimeout(() => (window.location.href = 'auth.html?redirect=account.html'), 800);
    }
  }

  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fullName = document.getElementById('profile-name').value.trim();
    const phone = document.getElementById('profile-phone').value.trim() || null;
    try {
      const user = await api('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phone }),
      });
      saveAuth(getToken(), user);
      showToast('Cập nhật thông tin thành công', 'success');
    } catch (err) {
      let msg = err.message;
      if (err.data?.errors) msg = Object.values(err.data.errors).join('. ');
      showToast(msg, 'error');
    }
  });

  document.getElementById('password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    if (newPassword.length < 6) {
      showToast('Mật khẩu mới phải từ 6 ký tự', 'error');
      return;
    }
    try {
      await api('/api/users/me/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      showToast('Đổi mật khẩu thành công', 'success');
      document.getElementById('password-form').reset();
    } catch (err) {
      showToast(err.message || 'Đổi mật khẩu thất bại', 'error');
    }
  });
});
