// useRegisterForm.ts
// Tách từ auth/page.tsx:
//   State   → dòng 73–85
//   Handler → dòng 98–103  (handleRegisterChange)
//   Validate→ dòng 124–144 (validateRegister)
//   Submit  → dòng 209–248 (handleRegisterSubmit)

import { useState } from 'react';

// ---- Pure function validate ----
function validateRegister(form: {
  ho_ten: string;
  dien_thoai: string;
  mat_khau: string;
  xac_nhan_mat_khau: string;
}) {
  const errors: Record<string, string> = {};

  if (!form.ho_ten.trim()) {
    errors.ho_ten = 'Họ tên là bắt buộc';
  }

  if (!form.dien_thoai.trim()) {
    errors.dien_thoai = 'Số điện thoại là bắt buộc';
  } else if (!/^(0|\+84)[3-9]\d{8}$/.test(form.dien_thoai.replace(/\s/g, ''))) {
    errors.dien_thoai = 'Số điện thoại không hợp lệ';
  }

  if (!form.mat_khau) {
    errors.mat_khau = 'Mật khẩu là bắt buộc';
  } else if (form.mat_khau.length < 6) {
    errors.mat_khau = 'Mật khẩu ít nhất 6 ký tự';
  }

  if (form.xac_nhan_mat_khau !== form.mat_khau) {
    errors.xac_nhan_mat_khau = 'Mật khẩu xác nhận không khớp';
  }

  return errors;
}

// ---- Custom Hook ----
// onSuccess: callback thay vì gọi setActiveTab('login') trực tiếp
// → hook không phụ thuộc vào tab system cha
export function useRegisterForm(onSuccess: () => void) {
  const [form, setForm] = useState({
    ho_ten: '',
    dien_thoai: '',
    mat_khau: '',
    xac_nhan_mat_khau: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [apiSuccess, setApiSuccess] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validateRegister(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    setApiError('');
    setApiSuccess('');

    // Backend yêu cầu email — dùng SĐT + '@phone.local' làm email giả
    const generatedEmail = form.dien_thoai.trim() + '@phone.local';

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: generatedEmail,
          mat_khau: form.mat_khau,
          ho_ten: form.ho_ten.trim(),
          dien_thoai: form.dien_thoai.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Đăng ký thất bại');

      setApiSuccess('Đăng ký tài khoản thành công! Bạn có thể dùng Số điện thoại để đăng nhập.');
      // Reset form về trạng thái ban đầu sau khi đăng ký
      setForm({ ho_ten: '', dien_thoai: '', mat_khau: '', xac_nhan_mat_khau: '' });

      // Chờ 1.5s cho user đọc thông báo, rồi gọi callback chuyển về Login
      setTimeout(() => onSuccess(), 1500);
    } catch (err: any) {
      setApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return {
    form,
    errors,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    loading,
    apiError,
    apiSuccess,
    handleChange,
    handleSubmit,
  };
}
