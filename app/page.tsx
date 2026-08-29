'use client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ChatWidget from './components/ChatWidget';
import Header from './components/Header';

type Category = {
  id?: string;
  ten?: string;
  label?: string;
  slug: string;
};

type Product = {
  id: string;
  ten: string;
  gia: number;
  gia_goc?: number | null;
  thuong_hieu?: string;
  mo_ta_ngan?: string;
  anh_san_pham?: { url_anh?: string; url?: string }[];
  danh_muc?: { slug: string }[];
};

const CATEGORY_EMOJI: Record<string, string> = {};

const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

export default function HomePage() {
  const [storeInfo, setStoreInfo] = useState<{
    ten_cua_hang?: string;
    email?: string;
    so_dien_thoai?: string;
    dien_thoai?: string;
    dia_chi?: string;
    mo_ta?: string;
    chinh_sach?: string;
  } | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [ads, setAds] = useState<any[]>([]);
  const [cartCount, setCartCount] = useState(0);

  const fetchCartCount = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
        setCartCount(guestCart.reduce((s: number, i: any) => s + i.so_luong, 0));
        return;
      }
      const res = await fetch('/api/cart', { headers: { 'Authorization': `Bearer ${token}` } });
      const json = await res.json();
      if (json.success && json.data?.items)
        setCartCount(json.data.items.reduce((s: number, i: any) => s + i.so_luong, 0));
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchCartCount(); }, []);
  
  // Tải cấu hình cửa hàng động từ CSDL
  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => { if (d.success && d.data) setStoreInfo(d.data); }).catch(() => {});
  }, []);

  // Tải danh mục sản phẩm động từ CSDL
  useEffect(() => {
    fetch('/api/products/categories')
      .then(r => r.json())
      .then(d => {
        if (d.success && d.data && Array.isArray(d.data)) {
          setCategories(d.data.map((c: any) => ({
            id: c.id,
            label: c.ten || c.label,
            slug: c.slug,
          })));
        }
      })
      .catch(() => {});
  }, []);

  // Tải danh sách sản phẩm nổi bật động từ CSDL
  useEffect(() => {
    fetch('/api/products/featured?limit=10')
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        let fetchedProducts = d.success && d.data ? d.data : [];
        setProducts(fetchedProducts);
        if (!d.success && !d.data) setFetchError(d.message || 'Lỗi API');
      })
      .catch(e => setFetchError(e.message))
      .finally(() => setLoadingProducts(false));
  }, []);

  // Tải quảng cáo động từ CSDL
  useEffect(() => {
    fetch('/api/ads').then(r => r.json()).then(d => { if (d.success && d.data) setAds(d.data); }).catch(() => {});
  }, []);

  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [isBannerHovered, setIsBannerHovered] = useState(false);

  // Tự động chuyển quảng cáo sau mỗi 2 giây
  useEffect(() => {
    if (ads.length <= 1 || isBannerHovered) return;
    const timer = setInterval(() => {
      setCurrentAdIndex(prev => (prev + 1) % ads.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [ads.length, isBannerHovered]);

  const handleAddToCart = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const existing = guestCart.find((item: any) => item.san_pham_id === product.id);
      if (existing) existing.so_luong += 1;
      else guestCart.push({ id: 'guest-' + Date.now(), san_pham_id: product.id, phien_ban_id: null, so_luong: 1, gia_tai_thoi_diem: product.gia, san_pham: product });
      localStorage.setItem('guestCart', JSON.stringify(guestCart));
      alert('Đã thêm vào giỏ hàng!');
      fetchCartCount();
      return;
    }
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ san_pham_id: product.id, phien_ban_id: null, so_luong: 1 }),
      });
      const json = await res.json();
      if (json.success) { alert('Đã thêm vào giỏ hàng!'); fetchCartCount(); }
      else alert('Lỗi: ' + json.message);
    } catch { alert('Lỗi kết nối máy chủ'); }
  };

  // Tính số cột và placeholder để sản phẩm luôn đầy hàng
  const COLS = 5;
  const remainder = products.length % COLS;
  const placeholderCount = remainder === 0 ? 0 : COLS - remainder;

  const currentAd = ads[currentAdIndex] || ads[0] || null;

  return (
    <div className="min-h-screen w-full bg-[#f5f7fa] text-blue-900 text-[15px] overflow-x-hidden">
      <ChatWidget />
      <Header cartCount={cartCount} />

      {/* ════════════════════ BANNER TỰ ĐỘNG CHUYỂN ════════════════════ */}
      <section style={{ background: 'linear-gradient(135deg, #0f2b6e 0%, #1e3a8a 45%, #1d4ed8 100%)', padding: '20px 16px', width: '100%' }}>
        <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto' }}>
          
          {/* Banner chính toàn chiều ngang tự co giãn hiển thị trọn vẹn */}
          {(() => {
            const rawLink = currentAd?.lien_ket;
            const link = (!rawLink || !rawLink.trim() || rawLink.trim() === '#') 
              ? '/products' 
              : (rawLink.trim().startsWith('http://') || rawLink.trim().startsWith('https://') || rawLink.trim().startsWith('/'))
                ? rawLink.trim()
                : `/${rawLink.trim()}`;
            const isExternal = link.startsWith('http://') || link.startsWith('https://');

            const hasImage = !!currentAd?.hinh_anh_url;

            return (
              <div
                onMouseEnter={() => setIsBannerHovered(true)}
                onMouseLeave={() => setIsBannerHovered(false)}
                style={{
                  borderRadius: 16,
                  position: 'relative',
                  overflow: 'hidden',
                  height: 'clamp(200px, 28vw, 380px)',
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  background: '#0a1d47',
                  border: '1px solid rgba(255,255,255,0.15)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                  cursor: 'pointer'
                }}
              >
                {/* Toàn bộ Banner có thể bấm vào được */}
                {isExternal ? (
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ position: 'absolute', inset: 0, zIndex: 3, textDecoration: 'none' }}
                  />
                ) : (
                  <Link
                    href={link}
                    style={{ position: 'absolute', inset: 0, zIndex: 3, textDecoration: 'none' }}
                  />
                )}

                {/* Background Images với Cross-fade Transition: Tự co giãn lấp đầy và rõ nét 100% */}
                {ads.length > 0 ? (
                  ads.map((ad, idx) => (
                    <div
                      key={ad.id || idx}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        opacity: idx === currentAdIndex ? 1 : 0,
                        transition: 'opacity 0.6s ease-in-out',
                        zIndex: idx === currentAdIndex ? 1 : 0,
                      }}
                    >
                      {ad.hinh_anh_url ? (
                        <img
                          src={ad.hinh_anh_url}
                          alt={ad.tieu_de || 'Banner'}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'fill',
                            display: 'block'
                          }}
                        />
                      ) : null}
                    </div>
                  ))
                ) : null}

                {/* Nếu chưa có ảnh tải lên: hiển thị banner mặc định với chữ */}
                {!hasImage && (
                  <>
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)', zIndex: 1 }} />
                    <div style={{ position: 'relative', zIndex: 2, padding: '32px 36px', maxWidth: 720 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#fbbf24', letterSpacing: 1.2, textTransform: 'uppercase', background: 'rgba(251,191,36,0.18)', padding: '4px 12px', borderRadius: 20, display: 'inline-block', marginBottom: 10 }}>
                        {currentAd ? 'Quảng cáo nổi bật' : 'Khuyến mãi hot hôm nay'}
                      </span>
                      <h2 style={{ color: '#fff', fontSize: 26, fontWeight: 900, margin: '0 0 10px', lineHeight: 1.3 }}>
                        {currentAd ? currentAd.tieu_de : 'Sale Cuối Tuần — Giảm đến 40%'}
                      </h2>
                      <p style={{ color: '#bfdbfe', fontSize: 14, margin: '0 0 20px', lineHeight: 1.5 }}>
                        {currentAd?.mo_ta || 'Laptop, PC Gaming, linh kiện máy tính chính hãng & bảo hành dài hạn'}
                      </p>
                      <span style={{ display: 'inline-block', padding: '10px 26px', background: '#f59e0b', color: '#0f172a', borderRadius: 10, fontWeight: 800, fontSize: 14, boxShadow: '0 4px 14px rgba(245,158,11,0.35)' }}>
                        Mua ngay →
                      </span>
                    </div>
                  </>
                )}

                {/* Nút điều hướng Trái / Phải khi có nhiều quảng cáo */}
                {ads.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentAdIndex(prev => (prev === 0 ? ads.length - 1 : prev - 1));
                      }}
                      style={{
                        position: 'absolute',
                        left: 16,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        zIndex: 5,
                        background: 'rgba(0,0,0,0.4)',
                        backdropFilter: 'blur(4px)',
                        color: '#fff',
                        border: '1px solid rgba(255,255,255,0.4)',
                        borderRadius: '50%',
                        width: 38,
                        height: 38,
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                        fontSize: 16,
                        fontWeight: 900,
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.7)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,0,0,0.4)'}
                      title="Quảng cáo trước"
                    >
                      ❮
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentAdIndex(prev => (prev + 1) % ads.length);
                      }}
                      style={{
                        position: 'absolute',
                        right: 16,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        zIndex: 5,
                        background: 'rgba(0,0,0,0.4)',
                        backdropFilter: 'blur(4px)',
                        color: '#fff',
                        border: '1px solid rgba(255,255,255,0.4)',
                        borderRadius: '50%',
                        width: 38,
                        height: 38,
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                        fontSize: 16,
                        fontWeight: 900,
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.7)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,0,0,0.4)'}
                      title="Quảng cáo tiếp theo"
                    >
                      ❯
                    </button>
                  </>
                )}

                {/* Dấu chấm chuyển Slide (Pagination Dots) */}
                {ads.length > 1 && (
                  <div style={{ position: 'absolute', bottom: 12, right: 24, zIndex: 5, display: 'flex', gap: 8, background: 'rgba(0,0,0,0.3)', padding: '4px 8px', borderRadius: 12 }}>
                    {ads.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentAdIndex(idx);
                        }}
                        style={{
                          width: idx === currentAdIndex ? 22 : 8,
                          height: 8,
                          borderRadius: 4,
                          background: idx === currentAdIndex ? '#fbbf24' : 'rgba(255,255,255,0.5)',
                          border: 'none',
                          cursor: 'pointer',
                          transition: 'all 0.3s ease',
                          padding: 0
                        }}
                        title={`Chuyển đến banner ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}

              </div>
            );
          })()}

        </div>
      </section>



      {/* ════════════════════ MAIN: SIDEBAR + SẢN PHẨM ════════════════════ */}
      <div className="flex flex-col md:flex-row gap-6 items-start" style={{ maxWidth: 1280, width: '100%', margin: '24px auto', padding: '0 16px', boxSizing: 'border-box' }}>

        {/* Sidebar danh mục — ẩn trên mobile */}
        <aside className="hidden md:block" style={{ width: 230, flexShrink: 0, background: '#fff', border: '1.5px solid #e0effe', borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 16px rgba(30,58,138,0.05)', position: 'sticky', top: 90 }}>
          <div style={{ background: 'linear-gradient(90deg, #1e3a8a, #2563eb)', color: '#fff', padding: '13px 16px', fontSize: 13, fontWeight: 800 }}>
            Danh mục sản phẩm
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            <li>
              <Link href="/products" style={{ display: 'block', padding: '10px 16px', fontSize: 13, color: '#1e3a5f', textDecoration: 'none', borderBottom: '1px solid #f0f4ff', fontWeight: 600 }}
                onMouseEnter={e => { e.currentTarget.style.background = '#eff6ff'; e.currentTarget.style.color = '#1d4ed8'; }}
                onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = '#1e3a5f'; }}>
                Tất cả sản phẩm
              </Link>
            </li>
            {categories.map(c => (
              <li key={c.slug}>
                <Link href={`/products?danh_muc=${c.slug}`}
                  style={{ display: 'block', padding: '10px 16px', fontSize: 13, color: '#1e3a5f', textDecoration: 'none', borderBottom: '1px solid #f0f4ff', transition: 'all .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#eff6ff'; e.currentTarget.style.color = '#1d4ed8'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = '#1e3a5f'; }}>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        {/* Nội dung chính */}
        <main style={{ flex: 1, minWidth: 0, width: '100%' }}>
          {/* Tiêu đề section */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 900, color: '#1e3a8a', margin: 0 }}>Sản phẩm nổi bật</h2>
              <p style={{ fontSize: 12, color: '#6b9fd4', margin: '3px 0 0' }}>Hàng chính hãng, cập nhật liên tục</p>
            </div>
            <Link href="/products" style={{ fontSize: 13, color: '#1d4ed8', fontWeight: 700, textDecoration: 'none', border: '1.5px solid #93c5fd', padding: '7px 16px', borderRadius: 8, background: '#eff6ff' }}>
              Xem tất cả →
            </Link>
          </div>

          {/* Product grid */}
          {loadingProducts ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-[14px]">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} style={{ background: '#e8f0fe', borderRadius: 12, height: 290, animation: 'pulse 1.5s ease-in-out infinite' }} />
              ))}
            </div>
          ) : fetchError ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fef2f2', borderRadius: 12, border: '1px solid #fecaca' }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>⚠️</div>
              <p style={{ color: '#dc2626', fontWeight: 700 }}>Lỗi tải dữ liệu</p>
              <p style={{ color: '#6b7280', fontSize: 13 }}>{fetchError}</p>
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#93c5fd' }}>
              <div style={{ fontSize: 50, marginBottom: 10 }}>📦</div>
              <p style={{ fontWeight: 700, color: '#1e3a8a' }}>Chưa có sản phẩm nào</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-[14px]">
              {products.map(p => {
                const slug = p.danh_muc?.[0]?.slug || '';
                const emoji = CATEGORY_EMOJI[slug] || '📦';
                const imgUrl = p.anh_san_pham?.[0]?.url || p.anh_san_pham?.[0]?.url_anh;
                return (
                  <div key={p.id} style={{ background: '#fff', border: '1.5px solid #e8edf5', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 10px rgba(30,58,138,0.06)', display: 'flex', flexDirection: 'column', transition: 'all .2s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 24px rgba(30,58,138,0.15)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 10px rgba(30,58,138,0.06)'; (e.currentTarget as HTMLDivElement).style.transform = ''; }}>
                    {/* Ảnh */}
                    <div style={{ height: 170, background: '#f0f5ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, position: 'relative', overflow: 'hidden' }}>
                      {imgUrl
                        ? <Image src={imgUrl} alt={p.ten} fill style={{ objectFit: 'contain', padding: 8 }} unoptimized />
                        : <span>{emoji}</span>
                      }
                    </div>
                    {/* Info */}
                    <div style={{ padding: '12px 12px 14px', flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <p style={{ fontSize: 11, color: '#3b82f6', margin: 0, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{p.thuong_hieu || ''}</p>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e3a5f', margin: 0, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.ten}</h3>
                      <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                        <div style={{ fontSize: 16, fontWeight: 900, color: '#1d4ed8' }}>{fmt(p.gia)}</div>
                        {p.gia_goc && <div style={{ fontSize: 12, color: '#9ca3af', textDecoration: 'line-through' }}>{fmt(p.gia_goc)}</div>}
                      </div>
                      {/* Actions */}
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <Link href={`/products/${p.id}`} style={{ flex: 1, padding: '7px 4px', textAlign: 'center', fontSize: 12, color: '#1d4ed8', border: '1.5px solid #93c5fd', borderRadius: 8, fontWeight: 600, textDecoration: 'none', background: '#fff' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
                          onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                          Chi tiết
                        </Link>
                        <button onClick={e => handleAddToCart(p, e)} style={{ flex: 1, padding: '7px 4px', textAlign: 'center', fontSize: 12, color: '#fff', background: '#2563eb', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
                          onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = '#1d4ed8'}
                          onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = '#2563eb'}>
                          Giỏ hàng
                        </button>
                        <Link href={`/products/${p.id}`} style={{ flex: 1, padding: '7px 4px', textAlign: 'center', fontSize: 12, color: '#fff', background: 'linear-gradient(90deg, #f97316, #ef4444)', borderRadius: 8, fontWeight: 700, textDecoration: 'none', border: 'none' }}>
                          Mua ngay
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
              {/* Placeholder để fill hàng cuối không bị lẻ */}
              {placeholderCount > 0 && Array.from({ length: placeholderCount }).map((_, i) => (
                <div key={`ph-${i}`} className="hidden md:flex flex-col items-center justify-center" style={{ background: '#fafcff', border: '1.5px dashed #dbeafe', borderRadius: 14, minHeight: 290, gap: 10 }}>
                  <Link href="/products" style={{ fontSize: 12, color: '#93c5fd', textDecoration: 'none', fontWeight: 600 }}>Xem thêm sản phẩm</Link>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ════════════════════ FOOTER ════════════════════ */}
      <footer className="w-full" style={{ background: '#ffffff', color: '#334155', borderTop: '2px solid #e2e8f0', marginTop: 24 }}>
        {/* Main footer — 3 cột đều nhau 33.33% khớp với Banner */}
        <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto', padding: '40px 16px', boxSizing: 'border-box' }}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 items-start">

            {/* Cột 1: Thương hiệu & Giới thiệu (1/3) */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <Image src="/logo_ct.png" alt="Logo" width={48} height={48} style={{ borderRadius: 10, objectFit: 'contain', background: '#fff', padding: 4, border: '1.5px solid #e2e8f0' }} />
                <div>
                  <div style={{ fontWeight: 900, fontSize: 18, color: '#0f172a' }}>{storeInfo?.ten_cua_hang || 'Tường PC solutions'}</div>
                  <div style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>Thiết bị máy tính chính hãng</div>
                </div>
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.8, color: '#475569', margin: '0 0 16px' }}>
                {storeInfo?.mo_ta || 'Cửa hàng thiết bị máy tính uy tín, chuyên cung cấp laptop, PC gaming, linh kiện và phụ kiện chính hãng với giá tốt nhất thị trường.'}
              </p>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Tổng đài tư vấn & đặt hàng:</div>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#2563eb', marginTop: 2 }}>{storeInfo?.so_dien_thoai || storeInfo?.dien_thoai || '0917607326'}</div>
              </div>
            </div>

            {/* Cột 2: Thông tin liên hệ & Hỗ trợ (1/3) */}
            <div>
              <h4 style={{ fontWeight: 800, color: '#0f172a', marginBottom: 16, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.8, borderLeft: '3px solid #2563eb', paddingLeft: 10 }}>
                Liên hệ & Hỗ trợ
              </h4>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <li style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                  <strong style={{ color: '#1e293b' }}>Địa chỉ:</strong> {storeInfo?.dia_chi || 'Cái Răng, Cần Thơ'}
                </li>
                <li style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                  <strong style={{ color: '#1e293b' }}>Hotline / Zalo:</strong> {storeInfo?.so_dien_thoai || storeInfo?.dien_thoai || '0917607326'}
                </li>
                <li style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                  <strong style={{ color: '#1e293b' }}>Email:</strong> {storeInfo?.email || 'hochituong645@gmail.com'}
                </li>
                <li style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                  <strong style={{ color: '#1e293b' }}>Giờ mở cửa:</strong> 8:00 – 21:30 (Thứ 2 – Chủ nhật)
                </li>
                <li style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                  <strong style={{ color: '#1e293b' }}>Chính sách:</strong> {storeInfo?.chinh_sach || 'Bảo hành chính hãng, đổi trả trong 7 ngày'}
                </li>
              </ul>
            </div>

            {/* Cột 3: Danh mục & Phương thức thanh toán (1/3) */}
            <div>
              <h4 style={{ fontWeight: 800, color: '#0f172a', marginBottom: 16, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.8, borderLeft: '3px solid #2563eb', paddingLeft: 10 }}>
                Danh mục & Thanh toán
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 12px', marginBottom: 18 }}>
                {categories.slice(0, 8).map(c => (
                  <Link key={c.slug} href={`/products?danh_muc=${c.slug}`} style={{ fontSize: 13, color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.color = '#2563eb'}
                    onMouseLeave={e => e.currentTarget.style.color = '#475569'}>
                    • {c.label}
                  </Link>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>Chấp nhận thanh toán:</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {['COD', 'Ngân hàng', 'Momo', 'ZaloPay', 'VNPay'].map(m => (
                    <span key={m} style={{ fontSize: 11, fontWeight: 700, color: '#334155', background: '#f8fafc', padding: '4px 10px', borderRadius: 6, border: '1px solid #e2e8f0' }}>{m}</span>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom bar copyright */}
        <div style={{ borderTop: '1px solid #f1f5f9', padding: '16px 0', background: '#fafcff' }}>
          <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto', padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 12, color: '#64748b', boxSizing: 'border-box' }}>
            <span>© 2026 {storeInfo?.ten_cua_hang || 'Tường PC solutions'}. All rights reserved.</span>
            <div style={{ display: 'flex', gap: 20 }}>
              {['Điều khoản dịch vụ', 'Chính sách bảo mật', 'Sitemap'].map(l => (
                <a key={l} href="#" style={{ color: '#64748b', textDecoration: 'none', fontSize: 12, transition: 'color 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#2563eb'}
                  onMouseLeave={e => e.currentTarget.style.color = '#64748b'}>{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
