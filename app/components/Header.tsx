'use client';
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search, User, ShoppingCart, LogOut, Package, Menu, X } from 'lucide-react';

const CATEGORIES = [
  { label: 'Máy tính', slug: 'may-tinh' },
  { label: 'Laptop', slug: 'laptop' },
  { label: 'Màn hình', slug: 'man-hinh' },
  { label: 'Bàn phím', slug: 'ban-phim' },
  { label: 'Tai nghe', slug: 'tai-nghe' },
  { label: 'Chuột', slug: 'chuot' },
  { label: 'Linh kiện', slug: 'linh-kien' },
  { label: 'Phụ kiện', slug: 'phu-kien' },
];

interface Props {
  cartCount?: number;
}

export default function Header({ cartCount = 0 }: Props) {
  const [search, setSearch] = useState('');
  const [user, setUser] = useState<{ ho_ten?: string; email?: string } | null>(null);
  const [dropOpen, setDropOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [storeInfo, setStoreInfo] = useState<{ ten_cua_hang?: string; mo_ta?: string } | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => { if (d.success && d.data) setStoreInfo(d.data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) setUser(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setDropOpen(false);
    window.location.href = '/';
  };

  const displayName = user?.ho_ten || user?.email?.split('@')[0] || '';

  return (
    <>
      {/* --- DESKTOP HEADER (Bản gốc) --- */}
      <header className="hidden md:block w-full" style={{ position: 'sticky', top: 0, zIndex: 100, background: '#1e3a8a', borderBottom: '2px solid #1d4ed8', boxShadow: '0 2px 10px rgba(30,58,138,0.2)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', alignItems: 'stretch', gap: 16, padding: '8px 20px' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0 }}>
            <Image src="/logo_ct.png" alt={storeInfo?.ten_cua_hang || 'Tường PC solutions'} width={44} height={44} style={{ borderRadius: 8, objectFit: 'contain' }} />
            <div style={{ lineHeight: 1.25 }}>
              <div style={{ fontWeight: 800, fontSize: 15, color: '#fff' }}>{storeInfo?.ten_cua_hang?.split(' ')[0] || 'Tường'}</div>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#93c5fd' }}>{storeInfo?.ten_cua_hang?.split(' ').slice(1).join(' ') || 'PC solutions'}</div>
            </div>
          </Link>

          <form style={{ flex: 1, display: 'flex', maxWidth: 500, alignSelf: 'center' }}
            onSubmit={e => { e.preventDefault(); if (search.trim()) window.location.href = `/products?q=${encodeURIComponent(search.trim())}`; }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm sản phẩm..."
              style={{ flex: 1, padding: '9px 14px', fontSize: 14, border: 'none', borderRadius: '8px 0 0 8px', outline: 'none', background: '#fff', color: '#1e3a5f' }} />
            <button type="submit" style={{ padding: '9px 16px', background: '#f59e0b', border: 'none', borderRadius: '0 8px 8px 0', cursor: 'pointer', color: '#1e3a5f', fontWeight: 700, fontSize: 15 }}>
               <Search size={18} />
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginLeft: 'auto', flexShrink: 0, alignItems: 'flex-end' }}>
            {!mounted ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{ width: 110, height: 38, borderRadius: 8, background: 'rgba(255,255,255,0.1)' }} />
                <div style={{ width: 110, height: 38, borderRadius: 8, background: 'rgba(255,255,255,0.1)' }} />
              </div>
            ) : user ? (
              <>
                <span style={{ fontSize: 13, color: '#bfdbfe', whiteSpace: 'nowrap' }}>
                   Chào <strong style={{ color: '#fff' }}>{displayName}</strong> ghé Shop!
                </span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div ref={dropRef} style={{ position: 'relative' }}>
                    <button onClick={() => setDropOpen(o => !o)}
                      style={{ padding: '8px 16px', borderRadius: 8, fontSize: 14, fontWeight: 600, border: '1px solid #60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, background: '#2563eb', color: '#fff', height: 38 }}>
                       <User size={16} /> Tài khoản 
                    </button>
                    {dropOpen && (
                      <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, minWidth: 180, background: '#1e3a8a', border: '1px solid #3b82f6', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.35)', overflow: 'hidden', zIndex: 200 }}>
                        <Link href="/profile" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px', fontSize: 14, color: '#e0effe', textDecoration: 'none', borderBottom: '1px solid rgba(255,255,255,0.08)' }}><User size={14} /> Hồ sơ</Link>
                        <Link href="/orders" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px', fontSize: 14, color: '#e0effe', textDecoration: 'none', borderBottom: '1px solid rgba(255,255,255,0.08)' }}><Package size={14} /> Đơn hàng</Link>
                        <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px', fontSize: 14, color: '#fca5a5', width: '100%', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}><LogOut size={14} /> Đăng xuất</button>
                      </div>
                    )}
                  </div>
                  <Link href="/cart" style={{ padding: '8px 16px', borderRadius: 8, fontSize: 14, fontWeight: 600, border: '1px solid #60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: '#1d4ed8', color: '#fff', height: 38, position: 'relative' }}>
                     <ShoppingCart size={16} /> Giỏ hàng
                    {cartCount > 0 && (
                      <span style={{ position: 'absolute', top: -6, right: -6, background: '#ef4444', color: '#fff', borderRadius: '50%', width: 18, height: 18, fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, border: '2px solid #1e3a8a' }}>{cartCount}</span>
                    )}
                  </Link>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Link href="/auth" style={{ padding: '8px 16px', borderRadius: 8, fontSize: 14, fontWeight: 600, border: '1px solid #60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: '#2563eb', color: '#fff', height: 38 }}>
                   <User size={16} /> Đăng nhập
                </Link>
                <Link href="/cart" style={{ padding: '8px 16px', borderRadius: 8, fontSize: 14, fontWeight: 600, border: '1px solid #60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', background: '#1d4ed8', color: '#fff', height: 38, position: 'relative' }}>
                   <ShoppingCart size={16} /> Giỏ hàng
                  {cartCount > 0 && (
                    <span style={{ position: 'absolute', top: -6, right: -6, background: '#ef4444', color: '#fff', borderRadius: '50%', width: 18, height: 18, fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, border: '2px solid #1e3a8a' }}>{cartCount}</span>
                  )}
                </Link>
              </div>
            )}
          </div>
        </div>
        <div style={{ background: '#1d4ed8', borderTop: '1px solid rgba(255,255,255,0.15)' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', alignItems: 'center', padding: '5px 20px', gap: 2, flexWrap: 'wrap' }}>
            {CATEGORIES.map(c => (
              <Link key={c.slug} href={`/products?danh_muc=${c.slug}`} style={{ padding: '5px 11px', fontSize: 13, color: '#bfdbfe', textDecoration: 'none', borderRadius: 6 }}>
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* --- MOBILE HEADER (Giao diện Android/Tailwind) --- */}
      <header className="block md:hidden sticky top-0 w-full z-50 bg-blue-900 border-b-2 border-blue-700 shadow-md">
        <div className="px-4 py-3 flex flex-col gap-3">
          <div className="flex items-center justify-between w-full shrink-0">
            <Link href="/" className="flex items-center gap-2">
              <Image src="/logo_ct.png" alt={storeInfo?.ten_cua_hang || 'Tường PC solutions'} width={40} height={40} className="rounded-lg object-contain" />
              <div className="leading-tight">
                <div className="font-extrabold text-[15px] text-white">{storeInfo?.ten_cua_hang?.split(' ')[0] || 'Tường'}</div>
                <div className="font-bold text-[13px] text-blue-300">{storeInfo?.ten_cua_hang?.split(' ').slice(1).join(' ') || 'PC solutions'}</div>
              </div>
            </Link>
            <div className="flex gap-3 items-center">
              <Link href="/cart" className="relative p-2 text-white">
                <ShoppingCart size={20} />
                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-4 h-4 text-[9px] flex items-center justify-center font-bold border border-blue-900">{cartCount}</span>
                )}
              </Link>
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-white p-1">
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
          <form className="flex w-full"
            onSubmit={e => { e.preventDefault(); if (search.trim()) window.location.href = `/products?q=${encodeURIComponent(search.trim())}`; }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm..."
              className="flex-1 px-3 py-2 text-sm border-none rounded-l-lg outline-none bg-white text-blue-900" />
            <button type="submit" className="px-4 py-2 bg-amber-500 text-blue-900 font-bold text-sm rounded-r-lg flex items-center justify-center">
              <Search size={18} />
            </button>
          </form>
        </div>
        {mobileMenuOpen && (
          <div className="bg-blue-800 border-t border-blue-700">
            <div className="flex flex-col px-4 py-2">
              {!mounted ? null : user ? (
                <div className="flex flex-col gap-2 py-2 border-b border-white/10">
                  <span className="text-[13px] text-blue-200">Chào <strong className="text-white">{displayName}</strong></span>
                  <Link href="/profile" className="text-white text-sm py-1 flex items-center gap-2"><User size={16}/> Hồ sơ</Link>
                  <Link href="/orders" className="text-white text-sm py-1 flex items-center gap-2"><Package size={16}/> Đơn hàng</Link>
                  <button onClick={handleLogout} className="text-red-300 text-sm py-1 text-left flex items-center gap-2"><LogOut size={16}/> Đăng xuất</button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 py-2 border-b border-white/10">
                  <Link href="/auth" className="text-white text-sm py-1 flex items-center gap-2"><User size={16}/> Đăng nhập / Đăng ký</Link>
                </div>
              )}
              <div className="py-2 flex flex-wrap gap-2">
                {CATEGORIES.map(c => (
                  <Link key={c.slug} href={`/products?danh_muc=${c.slug}`} className="text-sm text-blue-100 py-1.5 px-2 bg-blue-700 rounded-md">
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
