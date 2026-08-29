'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// ── Icons ────────────────────────────────────────────────────────────────────
const EyeIcon = ({ open }: { open: boolean }) =>
  open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  );

const UserIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const PhoneIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 5.47 5.47l.91-1.92a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
  </svg>
);

const GmailIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);

const LockIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const SpinnerIcon = () => (
  <svg className="auth-spinner" width="20" height="20" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeLinecap="round"/>
  </svg>
);

// ── Main Component ────────────────────────────────────────────────────────────
export default function AuthPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'forgot'>('login');

  // Forgot password state
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotForm, setForgotForm] = useState({ emailOrPhone: '', code: '', newPassword: '' });
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotApiError, setForgotApiError] = useState('');
  const [forgotApiSuccess, setForgotApiSuccess] = useState('');
  const [forgotEmailSentTo, setForgotEmailSentTo] = useState('');

  // Login form state
  const [loginForm, setLoginForm] = useState({ email: '', mat_khau: '' });
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginApiError, setLoginApiError] = useState('');
  const [loginApiSuccess, setLoginApiSuccess] = useState('');

  // Register form state
  const [registerForm, setRegisterForm] = useState({
    ho_ten: '',
    email: '',
    dien_thoai: '',
    mat_khau: '',
    xac_nhan_mat_khau: '',
  });
  const [registerErrors, setRegisterErrors] = useState<Record<string, string>>({});
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirmPass, setShowRegConfirmPass] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerApiError, setRegisterApiError] = useState('');
  const [registerApiSuccess, setRegisterApiSuccess] = useState('');

  useEffect(() => { setMounted(true); }, []);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLoginForm(prev => ({ ...prev, [name]: value }));
    setLoginErrors(prev => ({ ...prev, [name]: '' }));
    setLoginApiError('');
  };

  const handleRegisterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setRegisterForm(prev => ({ ...prev, [name]: value }));
    setRegisterErrors(prev => ({ ...prev, [name]: '' }));
    setRegisterApiError('');
  };

  const validateLogin = () => {
    const errors: Record<string, string> = {};
    if (!loginForm.email.trim()) {
      errors.email = 'Vui lòng nhập Gmail hoặc Số điện thoại';
    }
    if (!loginForm.mat_khau) errors.mat_khau = 'Mật khẩu là bắt buộc';
    setLoginErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRegister = () => {
    const errors: Record<string, string> = {};
    if (!registerForm.ho_ten.trim()) errors.ho_ten = 'Họ tên là bắt buộc';
    
    if (registerForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email.trim())) {
      errors.email = 'Địa chỉ email không hợp lệ';
    }

    if (!registerForm.dien_thoai.trim() && !registerForm.email.trim()) {
      errors.dien_thoai = 'Vui lòng nhập Số điện thoại hoặc Email';
    } else if (registerForm.dien_thoai.trim() && !/^(0|\+84)[3-9]\d{8}$/.test(registerForm.dien_thoai.replace(/\s/g, ''))) {
      errors.dien_thoai = 'Số điện thoại không hợp lệ';
    }

    if (!registerForm.mat_khau) {
      errors.mat_khau = 'Mật khẩu là bắt buộc';
    } else if (registerForm.mat_khau.length < 6) {
      errors.mat_khau = 'Mật khẩu ít nhất 6 ký tự';
    }
    if (registerForm.xac_nhan_mat_khau !== registerForm.mat_khau)
      errors.xac_nhan_mat_khau = 'Mật khẩu xác nhận không khớp';
    setRegisterErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLogin()) return;
    setLoginLoading(true);
    setLoginApiError('');
    setLoginApiSuccess('');
    let emailToSend = loginForm.email.trim();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSend, mat_khau: loginForm.mat_khau })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Đăng nhập thất bại');
      if (data.token) localStorage.setItem('token', data.token);
      if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
      try {
        const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
        if (guestCart.length > 0 && data.token) {
          for (const item of guestCart) {
            await fetch('/api/cart', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${data.token}` },
              body: JSON.stringify({ san_pham_id: item.san_pham_id, phien_ban_id: item.phien_ban_id, so_luong: item.so_luong })
            });
          }
          localStorage.removeItem('guestCart');
        }
      } catch (e) { console.error('Error syncing guest cart', e); }
      setLoginApiSuccess('Đăng nhập thành công!');
      setTimeout(() => { router.push('/'); }, 800);
    } catch (err: any) {
      setLoginApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateRegister()) return;
    setRegisterLoading(true);
    setRegisterApiError('');
    setRegisterApiSuccess('');
    
    const finalEmail = registerForm.email.trim() 
      ? registerForm.email.trim().toLowerCase() 
      : (registerForm.dien_thoai.trim() + '@phone.local');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: finalEmail, 
          mat_khau: registerForm.mat_khau, 
          ho_ten: registerForm.ho_ten.trim(), 
          dien_thoai: registerForm.dien_thoai.trim() 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Đăng ký thất bại');
      setRegisterApiSuccess('Đăng ký thành công! Bạn có thể dùng Email hoặc Số điện thoại để đăng nhập.');
      setRegisterForm({ ho_ten: '', email: '', dien_thoai: '', mat_khau: '', xac_nhan_mat_khau: '' });
      setTimeout(() => { setActiveTab('login'); }, 1500);
    } catch (err: any) {
      setRegisterApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleForgotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForgotForm(prev => ({ ...prev, [name]: value }));
    setForgotApiError('');
  };

  const handleRequestCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotForm.emailOrPhone.trim()) { setForgotApiError('Vui lòng nhập Email hoặc Số điện thoại'); return; }
    setForgotLoading(true);
    setForgotApiError('');
    setForgotApiSuccess('');
    let emailToSend = forgotForm.emailOrPhone.trim();
    if (!emailToSend.includes('@') && /^(0|\+84)[3-9]\d{8}$/.test(emailToSend.replace(/\s/g, ''))) {
      emailToSend = emailToSend + '@phone.local';
    }
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrPhone: emailToSend })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Lỗi gửi mã');
      setForgotApiSuccess(data.message);
      setForgotEmailSentTo(data.email);
      setForgotStep(2);
    } catch (err: any) {
      setForgotApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotForm.code.trim() || !forgotForm.newPassword) { setForgotApiError('Vui lòng nhập đủ thông tin'); return; }
    if (forgotForm.newPassword.length < 6) { setForgotApiError('Mật khẩu mới ít nhất 6 ký tự'); return; }
    setForgotLoading(true);
    setForgotApiError('');
    setForgotApiSuccess('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmailSentTo, code: forgotForm.code.trim(), newPassword: forgotForm.newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Đổi mật khẩu thất bại');
      setForgotApiSuccess(data.message);
      setForgotForm({ emailOrPhone: '', code: '', newPassword: '' });
      setTimeout(() => { setForgotStep(1); setActiveTab('login'); setForgotApiSuccess(''); }, 2000);
    } catch (err: any) {
      setForgotApiError(err.message || 'Có lỗi xảy ra');
    } finally {
      setForgotLoading(false);
    }
  };

  if (!mounted) return null;

  // ── Shared style helpers ──────────────────────────────────────────────────
  const iBase: React.CSSProperties = { border: 'none', outline: 'none', width: '100%', fontSize: 14, color: '#1f2937', background: 'transparent' };
  const fWrap = (err: boolean): React.CSSProperties => ({ display: 'flex', alignItems: 'center', gap: 10, border: `1px solid ${err ? '#ef4444' : '#d1d5db'}`, borderRadius: 8, padding: '12px 14px', background: '#fff', transition: 'border-color 0.2s' });
  const lbl: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6, display: 'block' };
  const errTxt: React.CSSProperties = { fontSize: 12, color: '#ef4444', marginTop: 4 };
  const ic = '#9ca3af';

  const AlertErr = ({ msg }: { msg: string }) => !msg ? null : (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '12px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      {msg}
    </div>
  );
  const AlertOk = ({ msg }: { msg: string }) => !msg ? null : (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', padding: '12px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12"/></svg>
      {msg}
    </div>
  );

  const SubmitBtn = ({ loading, children }: { loading: boolean; children: React.ReactNode }) => (
    <button type="submit" disabled={loading} style={{
      width: '100%', padding: '12px', borderRadius: 8, background: loading ? '#93c5fd' : '#2563eb',
      color: '#fff', border: 'none', fontSize: 15, fontWeight: 600,
      cursor: loading ? 'not-allowed' : 'pointer',
      transition: 'background 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      marginTop: '8px'
    }}>
      {loading ? <><SpinnerIcon /> Đang xử lý...</> : children}
    </button>
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', fontFamily: "'Inter', sans-serif" }}>
      <div style={{ width: '100%', maxWidth: 440, backgroundColor: '#ffffff', borderRadius: 12, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)', overflow: 'hidden' }}>
        
        {/* Brand Header */}
        <div style={{ padding: '32px 32px 0', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, backgroundColor: '#eff6ff', borderRadius: 12, marginBottom: 16 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: '0 0 8px' }}>Tường PC solutions</h1>
        </div>

        {activeTab !== 'forgot' && (
          <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', margin: '24px 32px 0' }}>
            <button onClick={() => setActiveTab('login')} style={{ flex: 1, padding: '12px', background: 'none', border: 'none', borderBottom: activeTab === 'login' ? '2px solid #2563eb' : '2px solid transparent', color: activeTab === 'login' ? '#2563eb' : '#6b7280', fontWeight: activeTab === 'login' ? 600 : 500, fontSize: 15, cursor: 'pointer' }}>Đăng nhập</button>
            <button onClick={() => setActiveTab('register')} style={{ flex: 1, padding: '12px', background: 'none', border: 'none', borderBottom: activeTab === 'register' ? '2px solid #2563eb' : '2px solid transparent', color: activeTab === 'register' ? '#2563eb' : '#6b7280', fontWeight: activeTab === 'register' ? 600 : 500, fontSize: 15, cursor: 'pointer' }}>Đăng ký</button>
          </div>
        )}

        <div style={{ padding: '32px' }}>
          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <AlertErr msg={loginApiError} />
              <AlertOk msg={loginApiSuccess} />

              <div>
                <label style={lbl}>Gmail hoặc Số điện thoại</label>
                <div style={fWrap(!!loginErrors.email)}>
                  <span style={{ color: ic, flexShrink: 0 }}><GmailIcon /></span>
                  <input type="text" name="email" placeholder="example@gmail.com" value={loginForm.email} onChange={handleLoginChange} required style={iBase} />
                </div>
                {loginErrors.email && <p style={errTxt}>{loginErrors.email}</p>}
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ ...lbl, marginBottom: 0 }}>Mật khẩu</label>
                  <button type="button" onClick={() => setActiveTab('forgot')} style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: 13, cursor: 'pointer', fontWeight: 500, padding: 0 }}>Quên mật khẩu?</button>
                </div>
                <div style={fWrap(!!loginErrors.mat_khau)}>
                  <span style={{ color: ic, flexShrink: 0 }}><LockIcon /></span>
                  <input type={showLoginPass ? 'text' : 'password'} name="mat_khau" placeholder="Nhập mật khẩu" value={loginForm.mat_khau} onChange={handleLoginChange} required style={iBase} />
                  <button type="button" onClick={() => setShowLoginPass(!showLoginPass)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: ic, padding: 0, flexShrink: 0 }}><EyeIcon open={showLoginPass} /></button>
                </div>
                {loginErrors.mat_khau && <p style={errTxt}>{loginErrors.mat_khau}</p>}
              </div>

              <SubmitBtn loading={loginLoading}>Đăng nhập</SubmitBtn>
            </form>
          )}

          {activeTab === 'register' && (
            <form onSubmit={handleRegisterSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <AlertErr msg={registerApiError} />
              <AlertOk msg={registerApiSuccess} />

              <div>
                <label style={lbl}>Họ và tên</label>
                <div style={fWrap(!!registerErrors.ho_ten)}>
                  <span style={{ color: ic, flexShrink: 0 }}><UserIcon /></span>
                  <input type="text" name="ho_ten" placeholder="Nguyễn Văn A" value={registerForm.ho_ten} onChange={handleRegisterChange} required style={iBase} />
                </div>
                {registerErrors.ho_ten && <p style={errTxt}>{registerErrors.ho_ten}</p>}
              </div>

              <div>
                <label style={lbl}>Địa chỉ Email (Gmail)</label>
                <div style={fWrap(!!registerErrors.email)}>
                  <span style={{ color: ic, flexShrink: 0 }}><GmailIcon /></span>
                  <input type="email" name="email" placeholder="example@gmail.com" value={registerForm.email} onChange={handleRegisterChange} style={iBase} />
                </div>
                {registerErrors.email && <p style={errTxt}>{registerErrors.email}</p>}
              </div>

              <div>
                <label style={lbl}>Số điện thoại</label>
                <div style={fWrap(!!registerErrors.dien_thoai)}>
                  <span style={{ color: ic, flexShrink: 0 }}><PhoneIcon /></span>
                  <input type="tel" name="dien_thoai" placeholder="0901234567" value={registerForm.dien_thoai} onChange={handleRegisterChange} required style={iBase} />
                </div>
                {registerErrors.dien_thoai && <p style={errTxt}>{registerErrors.dien_thoai}</p>}
              </div>

              <div>
                <label style={lbl}>Mật khẩu</label>
                <div style={fWrap(!!registerErrors.mat_khau)}>
                  <span style={{ color: ic, flexShrink: 0 }}><LockIcon /></span>
                  <input type={showRegPass ? 'text' : 'password'} name="mat_khau" placeholder="Tối thiểu 6 ký tự" value={registerForm.mat_khau} onChange={handleRegisterChange} required style={iBase} />
                  <button type="button" onClick={() => setShowRegPass(!showRegPass)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: ic, padding: 0, flexShrink: 0 }}><EyeIcon open={showRegPass} /></button>
                </div>
                {registerErrors.mat_khau && <p style={errTxt}>{registerErrors.mat_khau}</p>}
              </div>

              <div>
                <label style={lbl}>Xác nhận mật khẩu</label>
                <div style={fWrap(!!registerErrors.xac_nhan_mat_khau)}>
                  <span style={{ color: ic, flexShrink: 0 }}><LockIcon /></span>
                  <input type={showRegConfirmPass ? 'text' : 'password'} name="xac_nhan_mat_khau" placeholder="Nhập lại mật khẩu" value={registerForm.xac_nhan_mat_khau} onChange={handleRegisterChange} required style={iBase} />
                  <button type="button" onClick={() => setShowRegConfirmPass(!showRegConfirmPass)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: ic, padding: 0, flexShrink: 0 }}><EyeIcon open={showRegConfirmPass} /></button>
                </div>
                {registerErrors.xac_nhan_mat_khau && <p style={errTxt}>{registerErrors.xac_nhan_mat_khau}</p>}
              </div>

              <SubmitBtn loading={registerLoading}>Tạo tài khoản</SubmitBtn>
            </form>
          )}

          {activeTab === 'forgot' && (
            <div>
              <div style={{ marginBottom: 24, textAlign: 'center' }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: '0 0 8px' }}>Khôi phục mật khẩu</h2>
                <p style={{ fontSize: 14, color: '#6b7280', margin: 0 }}>
                  {forgotStep === 1 ? 'Nhập tài khoản để nhận mã xác nhận' : 'Kiểm tra email/SMS và nhập mã bên dưới'}
                </p>
              </div>

              {forgotStep === 1 ? (
                <form onSubmit={handleRequestCodeSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <AlertErr msg={forgotApiError} />
                  <div>
                    <label style={lbl}>Email hoặc Số điện thoại</label>
                    <div style={fWrap(false)}>
                      <span style={{ color: ic, flexShrink: 0 }}><GmailIcon /></span>
                      <input type="text" name="emailOrPhone" placeholder="example@gmail.com" value={forgotForm.emailOrPhone} onChange={handleForgotChange} required style={iBase} />
                    </div>
                  </div>
                  <SubmitBtn loading={forgotLoading}>Gửi mã xác nhận</SubmitBtn>
                </form>
              ) : (
                <form onSubmit={handleResetPasswordSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <AlertErr msg={forgotApiError} />
                  <AlertOk msg={forgotApiSuccess} />
                  
                  <div style={{ padding: '12px', backgroundColor: '#eff6ff', borderRadius: 8, fontSize: 13, color: '#1e40af', textAlign: 'center' }}>
                    Mã đã gửi đến: <strong>{forgotEmailSentTo}</strong>
                  </div>

                  <div>
                    <label style={lbl}>Mã xác nhận</label>
                    <div style={fWrap(false)}>
                      <input type="text" name="code" placeholder="• • • • • •" value={forgotForm.code} onChange={handleForgotChange} maxLength={6} required style={{ ...iBase, textAlign: 'center', letterSpacing: '0.2em', fontSize: 18 }} />
                    </div>
                  </div>

                  <div>
                    <label style={lbl}>Mật khẩu mới</label>
                    <div style={fWrap(false)}>
                      <span style={{ color: ic, flexShrink: 0 }}><LockIcon /></span>
                      <input type="password" name="newPassword" placeholder="Tối thiểu 6 ký tự" value={forgotForm.newPassword} onChange={handleForgotChange} required style={iBase} />
                    </div>
                  </div>

                  <SubmitBtn loading={forgotLoading}>Xác nhận đổi mật khẩu</SubmitBtn>
                </form>
              )}

              <div style={{ marginTop: 24, textAlign: 'center' }}>
                <button onClick={() => { setActiveTab('login'); setForgotStep(1); }} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: 14, cursor: 'pointer', fontWeight: 500 }}>
                  ← Quay lại đăng nhập
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
