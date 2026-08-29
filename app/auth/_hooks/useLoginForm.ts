// useLoginForm.ts
// Tách từ auth/page.tsx:
//   State   → dòng 66–71
//   Handler → dòng 91–96  (handleLoginChange)
//   Validate→ dòng 105–122 (validateLogin)
//   Submit  → dòng 146–207 (handleLoginSubmit + syncGuestCart)
//
// Đuôi .ts (không phải .tsx) vì file này không chứa JSX

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// ---- Pure function validate ----
// Tách ra ngoài hook để có thể unit test độc lập, không cần render UI:
//   validateLogin({ email: '', mat_khau: '' }) → { email: 'Vui lòng nhập...' }
function validateLogin(form: { email: string; mat_khau: string }) {
  const errors: Record<string, string> = {};
  const val = form.email.trim();

  if (!val) {
    errors.email = 'Vui lòng nhập Gmail hoặc Số điện thoại';
  } else {
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    const isPhone = /^(0|\+84)[3-9]\d{8}$/.test(val.replace(/\s/g, ''));
    if (!isEmail && !isPhone) {
      errors.email = 'Email hoặc Số điện thoại không hợp lệ';
    }
  }

  if (!form.mat_khau) {
    errors.mat_khau = 'Mật khẩu là bắt buộc';
  }

  return errors;
}

// ---- Helper: Sync guest cart sau khi login ----
// Tách ra hàm riêng để useLoginForm không bị phình to
// Không throw lỗi ra ngoài — sync cart thất bại không nên block đăng nhập
async function syncGuestCart(token: string) {
  try {
    const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
    if (guestCart.length === 0) return;

    for (const item of guestCart) {
      await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          san_pham_id: item.san_pham_id,
          phien_ban_id: item.phien_ban_id,
          so_luong: item.so_luong,
        }),
      });
    }
    localStorage.removeItem('guestCart');
  } catch (e) {
    console.error('Sync guest cart failed:', e);
  }
}

// ---- Custom Hook ----
export function useLoginForm() {
  const router = useRouter();

  // Chỉ chứa state của Login — không lẫn với Register hay Forgot
  const [form, setForm] = useState({ email: '', mat_khau: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [apiSuccess, setApiSuccess] = useState('');

  // Clear lỗi của field vừa sửa → UX tốt hơn (lỗi biến mất khi user gõ lại)
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate trước — tránh request thừa nếu form chưa hợp lệ
    const validationErrors = validateLogin(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return; // Early return — không cần else lồng nhau
    }

    setLoading(true);
    setApiError('');
    setApiSuccess('');

    // SĐT không có '@' → giả lập email để gửi lên backend
    let emailToSend = form.email.trim();
    if (!emailToSend.includes('@')) emailToSend += '@phone.local';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSend, mat_khau: form.mat_khau }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Đăng nhập thất bại');

      if (data.token) localStorage.setItem('token', data.token);
      if (data.user) localStorage.setItem('user', JSON.stringify(data.user));

      // Merge giỏ hàng guest vào tài khoản sau khi login
      await syncGuestCart(data.token);

      setApiSuccess('Đăng nhập thành công!');
      // Delay 800ms để user thấy thông báo trước khi redirect
      setTimeout(() => router.push('/'), 800);
    } catch (err: any) {
      setApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      // finally luôn chạy dù thành công hay thất bại → đảm bảo tắt loading
      setLoading(false);
    }
  };

  return {
    form,
    errors,
    showPassword,
    setShowPassword,
    loading,
    apiError,
    apiSuccess,
    handleChange,
    handleSubmit,
  };
}
