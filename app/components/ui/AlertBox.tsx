// AlertBox.tsx
// Thay thế 7 lần lặp div thông báo lỗi/thành công trong auth/page.tsx:
//   dòng 462–466  (Login - error)
//   dòng 468–472  (Login - success)
//   dòng 607–611  (Register - error)
//   dòng 613–617  (Register - success)
//   dòng 681–685  (Forgot step1 - error)
//   dòng 748–752  (Forgot step2 - error)
//   dòng 754–758  (Forgot step2 - success)
//
// Pattern: Variant Pattern — 1 component nhận `type` prop, tra cứu style từ object
// Điểm đặc biệt: tự return null nếu message rỗng →
//   caller viết <AlertBox type="error" message={apiError} />
//   thay vì {apiError && <div>...</div>}

import React from 'react';

/** Các loại alert được hỗ trợ */
type AlertType = 'error' | 'success';

/**
 * Object tra cứu style theo type.
 * Đây là Single Source of Truth cho màu sắc alert.
 * Muốn thay màu sau này → chỉ sửa 1 chỗ tại đây.
 */
const ALERT_STYLES: Record<AlertType, React.CSSProperties> = {
  error: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#dc2626',
  },
  success: {
    background: '#ecfdf5',
    border: '1px solid #a7f3d0',
    color: '#059669',
  },
};

interface AlertBoxProps {
  /** Loại alert — quyết định màu sắc */
  type: AlertType;
  /** Nội dung thông báo. Nếu rỗng → component không render gì */
  message: string;
}

export const AlertBox = ({ type, message }: AlertBoxProps) => {
  // Guard clause: không render nếu không có message
  // Nhờ đây, caller không cần bọc điều kiện bên ngoài
  if (!message) return null;

  return (
    <div
      style={{
        ...ALERT_STYLES[type], // Spread style tương ứng với type
        padding: '10px 12px',
        borderRadius: 10,
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      {message}
    </div>
  );
};
