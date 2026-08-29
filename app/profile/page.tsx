'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type UserProfile = {
  id?: number;
  ho_ten?: string;
  email?: string;
  dien_thoai?: string;
  vai_tro?: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    try {
      const raw = localStorage.getItem('user');
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed) {
        router.replace('/auth');
        return;
      }
      setUser(parsed);
    } catch {
      router.replace('/auth');
    }
  }, [router]);

  if (!mounted) return null;

  if (!user) {
    return null;
  }

  return (
    <main style={{ maxWidth: 960, margin: '40px auto', padding: '0 20px' }}>
      <div style={{ background: '#ffffff', borderRadius: 20, boxShadow: '0 12px 32px rgba(15, 23, 42, 0.10)', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
        <div style={{ background: 'linear-gradient(135deg, #1d4ed8, #2563eb)', padding: '28px 28px 22px', color: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,255,255,0.14)', display: 'grid', placeItems: 'center', fontSize: 28, fontWeight: 800 }}>
              {user.ho_ten?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <div style={{ fontSize: 12, letterSpacing: 1.2, opacity: 0.8, textTransform: 'uppercase' }}>Hồ sơ cá nhân</div>
              <h1 style={{ margin: '8px 0 0', fontSize: 32, lineHeight: 1.2 }}>{user.ho_ten || 'Khách hàng'}</h1>
            </div>
          </div>
        </div>

        <div style={{ padding: 28 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
            <div style={{ background: '#f8fafc', borderRadius: 16, padding: 20, border: '1px solid #e2e8f0' }}>
              <div style={{ color: '#64748b', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>Email</div>
              <div style={{ marginTop: 12, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{user.email || 'Chưa cập nhật'}</div>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: 16, padding: 20, border: '1px solid #e2e8f0' }}>
              <div style={{ color: '#64748b', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>Số điện thoại</div>
              <div style={{ marginTop: 12, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{user.dien_thoai || 'Chưa cập nhật'}</div>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: 16, padding: 20, border: '1px solid #e2e8f0' }}>
              <div style={{ color: '#64748b', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>Vai trò</div>
              <div style={{ marginTop: 12, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{user.vai_tro || 'Customer'}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => router.push('/')}
              style={{ background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 10, padding: '12px 18px', fontWeight: 700, cursor: 'pointer' }}
            >
              Về trang chủ
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                router.push('/auth');
              }}
              style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: 10, padding: '12px 18px', fontWeight: 700, cursor: 'pointer' }}
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
