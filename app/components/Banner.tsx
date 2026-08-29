'use client';
import Link from 'next/link';

interface Props {
  ads: any[];
}

export default function Banner({ ads }: Props) {
  return (
    <section style={{ background: 'linear-gradient(135deg, #0f2b6e 0%, #1e3a8a 45%, #1d4ed8 100%)', padding: '20px 16px', width: '100%' }}>
      <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto' }}>
        <div style={{
          borderRadius: 16, position: 'relative', overflow: 'hidden',
          minHeight: 280, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
          background: '#1a3568', border: '1px solid rgba(255,255,255,0.15)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
        }}>
          {ads[0]?.hinh_anh_url && (
            <img src={ads[0].hinh_anh_url} alt={ads[0].tieu_de || 'Banner'} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }} />
          )}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,25,80,0.92) 0%, rgba(10,25,80,0.4) 60%, transparent 100%)', zIndex: 1 }} />
          <div style={{ position: 'relative', zIndex: 2, padding: '32px 36px', maxWidth: 720 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#fbbf24', letterSpacing: 1.2, textTransform: 'uppercase', background: 'rgba(251,191,36,0.18)', padding: '4px 12px', borderRadius: 20, display: 'inline-block', marginBottom: 10 }}>
              {ads[0] ? 'Quảng cáo nổi bật' : 'Khuyến mãi hot hôm nay'}
            </span>
            <h2 style={{ color: '#fff', fontSize: 26, fontWeight: 900, margin: '0 0 10px', lineHeight: 1.3 }}>
              {ads[0] ? ads[0].tieu_de : 'Sale Cuối Tuần — Giảm đến 40%'}
            </h2>
            <p style={{ color: '#bfdbfe', fontSize: 14, margin: '0 0 20px', lineHeight: 1.5 }}>
              {ads[0] ? '' : 'Laptop, PC Gaming, linh kiện máy tính chính hãng & bảo hành dài hạn'}
            </p>
            <Link
              href={ads[0]?.lien_ket || '/products'}
              style={{ display: 'inline-block', padding: '10px 26px', background: '#f59e0b', color: '#0f172a', borderRadius: 10, fontWeight: 800, fontSize: 14, textDecoration: 'none', boxShadow: '0 4px 14px rgba(245,158,11,0.35)', transition: 'transform 0.15s' }}
            >
              {ads[0] ? 'Xem ngay →' : 'Khám phá ngay →'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
