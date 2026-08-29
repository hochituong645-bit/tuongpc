// useForgotPasswordForm.ts
// Tách từ auth/page.tsx:
//   State   → dòng 58–63
//   Handler → dòng 250–254 (handleForgotChange)
//   Submit1 → dòng 256–289 (handleRequestCodeSubmit)
//   Submit2 → dòng 291–331 (handleResetPasswordSubmit)
//
// Flow 2 bước:
//   step 1: nhập email/SĐT → gửi mã OTP
//   step 2: nhập OTP + mật khẩu mới → đổi mật khẩu

import { useState } from 'react';

// ---- Custom Hook ----
// onBack: callback khi hoàn thành → chuyển về tab Login
export function useForgotPasswordForm(onBack: () => void) {
  // step quản lý bước hiện tại của flow Forgot Password
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState({
    emailOrPhone: '',
    code: '',
    newPassword: '',
  });
  // emailSentTo lưu email thực tế đã gửi OTP (để hiển thị ở step 2)
  const [emailSentTo, setEmailSentTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [apiSuccess, setApiSuccess] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setApiError('');
  };

  // ---- Bước 1: Gửi mã OTP ----
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.emailOrPhone.trim()) {
      setApiError('Vui lòng nhập Email hoặc Số điện thoại');
      return;
    }

    setLoading(true);
    setApiError('');
    setApiSuccess('');

    // Nếu nhập SĐT → chuyển về dạng email giả để gửi lên backend
    let emailToSend = form.emailOrPhone.trim();
    if (
      !emailToSend.includes('@') &&
      /^(0|\+84)[3-9]\d{8}$/.test(emailToSend.replace(/\s/g, ''))
    ) {
      emailToSend = emailToSend + '@phone.local';
    }

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrPhone: emailToSend }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Lỗi gửi mã');

      setApiSuccess(data.message);
      setEmailSentTo(data.email); // Lưu email thực để hiển thị ở step 2
      setStep(2);                 // Chuyển sang bước nhập OTP
    } catch (err: any) {
      setApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  // ---- Bước 2: Đổi mật khẩu với OTP ----
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.code.trim() || !form.newPassword) {
      setApiError('Vui lòng nhập đủ thông tin');
      return;
    }
    if (form.newPassword.length < 6) {
      setApiError('Mật khẩu mới ít nhất 6 ký tự');
      return;
    }

    setLoading(true);
    setApiError('');
    setApiSuccess('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailSentTo,       // Email lưu từ step 1
          code: form.code.trim(),
          newPassword: form.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Đổi mật khẩu thất bại');

      setApiSuccess(data.message);
      setForm({ emailOrPhone: '', code: '', newPassword: '' });

      // Chờ 2s cho user đọc thông báo → reset flow và về Login
      setTimeout(() => {
        setStep(1);
        setApiSuccess('');
        onBack(); // Gọi callback chuyển về tab Login
      }, 2000);
    } catch (err: any) {
      setApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return {
    step,
    form,
    emailSentTo,
    loading,
    apiError,
    apiSuccess,
    handleChange,
    handleRequestCode,
    handleResetPassword,
  };
}
