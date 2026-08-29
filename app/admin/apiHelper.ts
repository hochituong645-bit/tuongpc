const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export const getAdminToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('adminToken');
};

export const adminFetch = async (path: string, options: RequestInit = {}) => {
  const token = getAdminToken();

  if (!token) {
    throw new Error('Bạn chưa đăng nhập admin hoặc phiên đăng nhập đã hết hạn.');
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Lỗi server');
    }

    return data;
  } catch (error: any) {
    const msg = error?.message || 'Failed to fetch';
    if (msg === 'Failed to fetch') {
      throw new Error('Không thể kết nối tới backend. Hãy chắc chắn server đang chạy ở ');
    }
    throw new Error(msg);
  }
};
