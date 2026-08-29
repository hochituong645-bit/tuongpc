// FormField.tsx
// Thay thế 8 lần lặp input wrapper trong auth/page.tsx:
//   dòng 410–427  (Login - email)
//   dòng 429–454  (Login - password)
//   dòng 513–531  (Register - họ tên)
//   dòng 533–551  (Register - điện thoại)
//   dòng 553–578  (Register - mật khẩu)
//   dòng 580–605  (Register - xác nhận mật khẩu)
//   dòng 663–679  (Forgot - email/SĐT)
//   dòng 712–728  (Forgot - OTP code)
//
// Pattern: Compound Component — dùng `children` thay vì `input` prop
// để password field có thể nhúng thêm nút EyeIcon bên trong wrapper

import { ReactNode } from 'react';

interface FormFieldProps {
  /** Nhãn hiển thị phía trên input. VD: "Mật khẩu *" */
  label: string;
  /** Chuỗi lỗi validation. Nếu rỗng/undefined → không render error span */
  error?: string;
  /** Icon trái của input. VD: <LockIcon />. Bỏ qua nếu không cần */
  icon?: ReactNode;
  /** Input element — dùng children để linh hoạt (có thể nhúng nút toggle) */
  children: ReactNode;
}

export const FormField = ({ label, error, icon, children }: FormFieldProps) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>

    {/* Nhãn field — uppercase nhỏ, style đồng nhất với design gốc */}
    <label
      style={{
        fontSize: 11,
        fontWeight: 700,
        color: '#475569',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
      }}
    >
      {label}
    </label>

    {/* Input wrapper: chứa icon + children (input) + bất kỳ element nào thêm vào */}
    {/* borderColor tự đổi đỏ khi có lỗi — logic này giờ chỉ viết 1 lần duy nhất */}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        border: '1.5px solid',
        borderColor: error ? '#ef4444' : '#bfdbfe',
        borderRadius: 12,
        padding: '11px 14px',
        background: '#fff',
      }}
    >
      {/* Chỉ render icon wrapper nếu icon prop được truyền vào */}
      {icon && <span style={{ color: '#64748b' }}>{icon}</span>}

      {/* children = <input> element (và tuỳ chọn: nút toggle EyeIcon) */}
      {children}
    </div>

    {/* Chỉ render span lỗi nếu có lỗi — không tốn DOM node khi không cần */}
    {error && (
      <span style={{ fontSize: 12, color: '#ef4444' }}>{error}</span>
    )}
  </div>
);
