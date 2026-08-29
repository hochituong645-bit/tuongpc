'use client';
import { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import ChatWidget from '../components/ChatWidget';
import Header from '../components/Header';

const CATEGORIES = [
  { label: 'Máy tính hoàn chỉnh', slug: 'may-tinh' },
  { label: 'Laptop', slug: 'laptop' },
  { label: 'Màn hình', slug: 'man-hinh' },
  { label: 'Bàn phím', slug: 'ban-phim' },
  { label: 'Tai nghe', slug: 'tai-nghe' },
  { label: 'Chuột', slug: 'chuot' },
  { label: 'Linh kiện', slug: 'linh-kien' },
  { label: 'Phụ kiện', slug: 'phu-kien' },
];

const CATEGORY_EMOJI: Record<string, string> = {};

const CATEGORIES_LABEL: Record<string, string> = {
  'may-tinh': 'Máy tính hoàn chỉnh', 'laptop': 'Laptop', 'man-hinh': 'Màn hình',
  'ban-phim': 'Bàn phím', 'tai-nghe': 'Tai nghe', 'chuot': 'Chuột',
  'linh-kien': 'Linh kiện', 'phu-kien': 'Phụ kiện',
};

type Product = {
  id: string;
  ten: string;
  gia: number;
  gia_goc?: number | null;
  thuong_hieu?: string;
  anh_san_pham?: { url_anh?: string; url?: string }[];
  danh_muc?: { slug: string }[];
};

type Pagination = { total: number; page: number; limit: number; totalPages: number };

const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

const selectStyle: React.CSSProperties = {
  padding: '9px 14px', fontSize: 14, background: '#fff', color: '#1e3a5f',
  border: '1.5px solid #93c5fd', borderRadius: 8, outline: 'none',
  cursor: 'pointer', minWidth: 160, fontWeight: 500,
};

function ProductsContent() {
  const searchParams = useSearchParams();
  const querySearch = searchParams.get('q') || '';
  const queryDanhMuc = searchParams.get('danh_muc') || '';

  const [search, setSearch] = useState(querySearch);
  const [debouncedSearch, setDebouncedSearch] = useState(querySearch);
  const [brand, setBrand] = useState('Tất cả');
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchCartCount = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
        const totalQty = guestCart.reduce((sum: number, item: any) => sum + item.so_luong, 0);
        setCartCount(totalQty);
        return;
      }
      const res = await fetch('/api/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data?.items) {
        const totalQty = json.data.items.reduce((sum: number, item: any) => sum + item.so_luong, 0);
        setCartCount(totalQty);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchCartCount(); }, []);

  useEffect(() => { setSearch(querySearch); setDebouncedSearch(querySearch); setPage(1); }, [querySearch]);
  useEffect(() => { setPage(1); setBrand('Tất cả'); }, [queryDanhMuc]);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    fetch('/api/products/brands')
      .then(r => r.json()).then(d => { if (d.success) setBrands(d.data); }).catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '12' });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (queryDanhMuc) params.set('danh_muc', queryDanhMuc);
      if (brand !== 'Tất cả') params.set('thuong_hieu', brand);
      if (sort === 'asc') { params.set('sort', 'gia'); params.set('order', 'ASC'); }
      if (sort === 'desc') { params.set('sort', 'gia'); params.set('order', 'DESC'); }
      const res = await fetch(`/api/products?${params}`);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      if (data.success) { 
        setProducts(data.data); 
        setPagination(data.pagination);
        setFetchError(null);
      } else {
        setFetchError(data.message || "Lỗi API");
      }
    } catch (e: any) {
      console.error("Fetch products error:", e);
      setFetchError(e.message || "Không thể kết nối đến máy chủ");
    } finally { setLoading(false); }
  }, [page, debouncedSearch, queryDanhMuc, brand, sort]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleAddToCart = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const existing = guestCart.find((item: any) => item.san_pham_id === product.id && item.phien_ban_id === null);
      if (existing) {
        existing.so_luong += 1;
      } else {
        guestCart.push({
          id: 'guest-' + Date.now(),
          san_pham_id: product.id,
          phien_ban_id: null,
          so_luong: 1,
          gia_tai_thoi_diem: product.gia,
          san_pham: product
        });
      }
      localStorage.setItem('guestCart', JSON.stringify(guestCart));
      alert('Đã thêm sản phẩm vào giỏ hàng!');
      fetchCartCount();
      return;
    }

    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          san_pham_id: product.id,
          phien_ban_id: null,
          so_luong: 1
        })
      });
      const json = await res.json();
      if (json.success) {
        alert('Đã thêm sản phẩm vào giỏ hàng!');
        fetchCartCount();
      } else {
        alert('Lỗi: ' + json.message);
      }
    } catch (err) {
      alert('Lỗi kết nối máy chủ');
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-blue-900 text-[15px]">
      <ChatWidget />
      <Header cartCount={cartCount} />
      <div className="flex flex-col md:flex-row gap-6 max-w-[1200px] my-10 mx-auto px-5 pb-20 items-start">
        {/* Sidebar */}
        <aside style={{ width: 230, flexShrink: 0, background: '#fff', border: '1.5px solid #e0effe', borderRadius: 16, overflow: 'hidden', boxShadow: '0 4px 16px rgba(30,58,138,0.05)', position: 'sticky', top: 90 }} className="hidden md:block">
          <div style={{ background: 'linear-gradient(90deg,#1e3a8a,#2563eb)', color: '#fff', padding: '13px 16px', fontSize: 13, fontWeight: 800 }}>Danh mục sản phẩm</div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            <li>
              <Link href="/products" style={{ display: 'block', padding: '10px 16px', fontSize: 13, textDecoration: 'none', borderBottom: '1px solid #f0f4ff', background: !queryDanhMuc ? '#eff6ff' : '', color: !queryDanhMuc ? '#1d4ed8' : '#1e3a5f', fontWeight: !queryDanhMuc ? 700 : 400 }}
                onMouseEnter={e => { e.currentTarget.style.background = '#eff6ff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = !queryDanhMuc ? '#eff6ff' : ''; }}>
                Tất cả sản phẩm
              </Link>
            </li>
            {CATEGORIES.map(c => {
              const isActive = queryDanhMuc === c.slug;
              return (
                <li key={c.slug}>
                  <Link href={`/products?danh_muc=${c.slug}`}
                    style={{ display: 'block', padding: '10px 16px', fontSize: 13, textDecoration: 'none', borderBottom: '1px solid #f0f4ff', background: isActive ? '#eff6ff' : '', color: isActive ? '#1d4ed8' : '#1e3a5f', fontWeight: isActive ? 700 : 400 }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#eff6ff'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = isActive ? '#eff6ff' : ''; }}>
                    {c.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        <main className="flex-1 min-w-0">
          {/* Breadcrumb */}
          <div style={{ fontSize: 13, color: '#6b9fd4', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Link href="/" style={{ color: '#6b9fd4', textDecoration: 'none' }}>Home</Link>
            <span>/</span>
            <Link href="/products" style={{ color: '#6b9fd4', textDecoration: 'none' }}>Sản phẩm</Link>
            {queryDanhMuc && <><span>/</span><span style={{ color: '#1e3a5f', fontWeight: 600 }}>{CATEGORIES_LABEL[queryDanhMuc] || queryDanhMuc}</span></>}
          </div>

          {/* Title + count */}
          <div style={{ marginBottom: 14, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 900, color: '#1e3a8a', margin: 0 }}>{queryDanhMuc ? (CATEGORIES_LABEL[queryDanhMuc] || 'Sản phẩm') : 'Tất cả sản phẩm'}</h1>
              <p style={{ fontSize: 12, color: '#6b9fd4', marginTop: 3, margin: 0 }}>{pagination ? `Tìm thấy ${pagination.total} sản phẩm` : 'Đang tải...'}</p>
            </div>
          </div>

          {/* Filter bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18, padding: '14px 16px', background: '#fff', borderRadius: 12, border: '1.5px solid #dbeafe', boxShadow: '0 2px 8px rgba(30,58,138,0.04)' }}>
            <div style={{ flex: 2, minWidth: 200 }}>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm kiếm sản phẩm..."
                style={{ width: '100%', padding: '9px 14px', fontSize: 13, background: '#f8fbff', color: '#1e3a5f', border: '1.5px solid #bfdbfe', borderRadius: 8, outline: 'none', boxSizing: 'border-box' }}
                onFocus={e => e.currentTarget.style.borderColor = '#3b82f6'}
                onBlur={e => e.currentTarget.style.borderColor = '#bfdbfe'}
              />
            </div>
            <div style={{ flex: 1, minWidth: 160 }}>
              <select
                value={brand}
                onChange={e => { setBrand(e.target.value); setPage(1); }}
                style={{ width: '100%', padding: '9px 14px', fontSize: 13, background: '#f8fbff', color: '#1e3a5f', border: '1.5px solid #bfdbfe', borderRadius: 8, outline: 'none', cursor: 'pointer', boxSizing: 'border-box' }}
              >
                <option value="Tất cả">Tất cả thương hiệu</option>
                {brands.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 150 }}>
              <select
                value={sort}
                onChange={e => { setSort(e.target.value); setPage(1); }}
                style={{ width: '100%', padding: '9px 14px', fontSize: 13, background: '#f8fbff', color: '#1e3a5f', border: '1.5px solid #bfdbfe', borderRadius: 8, outline: 'none', cursor: 'pointer', boxSizing: 'border-box' }}
              >
                <option value="default">Sắp xếp mặc định</option>
                <option value="asc">Giá: Thấp → Cao</option>
                <option value="desc">Giá: Cao → Thấp</option>
              </select>
            </div>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (<div key={i} className="bg-blue-50/50 rounded-lg h-[290px] animate-pulse" />))}
            </div>
          ) : fetchError ? (
            <div className="text-center py-16 text-red-500 bg-red-50 rounded-xl border border-red-200">
              <div className="text-4xl mb-3">⚠️</div>
              <p className="text-base font-semibold">Lỗi tải dữ liệu</p>
              <p className="text-sm mt-2">{fetchError}</p>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 text-blue-400">
              <div className="text-5xl mb-3"></div>
              <p className="text-base font-semibold text-blue-900">Không tìm thấy sản phẩm</p>
              <p className="text-sm mt-1.5">Thử tìm kiếm với từ khóa khác nhé!</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 md:gap-[14px]">
              {products.map(p => {
                const slug = p.danh_muc?.[0]?.slug || '';
                const emoji = CATEGORY_EMOJI[slug] || '📦';
                const imgUrl = p.anh_san_pham?.[0]?.url || p.anh_san_pham?.[0]?.url_anh;
                return (
                  <div key={p.id}
                    style={{ background: '#fff', border: '1.5px solid #e8edf5', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 10px rgba(30,58,138,0.06)', display: 'flex', flexDirection: 'column', transition: 'all .2s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 24px rgba(30,58,138,0.15)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 10px rgba(30,58,138,0.06)'; (e.currentTarget as HTMLDivElement).style.transform = ''; }}>
                    <div style={{ height: 160, background: '#f0f5ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, position: 'relative', overflow: 'hidden' }}>
                      {imgUrl ? <Image src={imgUrl} alt={p.ten} fill style={{ objectFit: 'contain', padding: 8 }} unoptimized /> : <span>{emoji}</span>}
                    </div>
                    <div style={{ padding: '12px 12px 14px', flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <p style={{ fontSize: 11, color: '#3b82f6', margin: 0, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{p.thuong_hieu || ''}</p>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e3a5f', margin: 0, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.ten}</h3>
                      <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                        <div style={{ fontSize: 16, fontWeight: 900, color: '#1d4ed8' }}>{fmt(p.gia)}</div>
                        {p.gia_goc && <div style={{ fontSize: 12, color: '#9ca3af', textDecoration: 'line-through' }}>{fmt(p.gia_goc)}</div>}
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <Link href={`/products/${p.id}`} style={{ flex: 1, padding: '7px 4px', textAlign: 'center', fontSize: 12, color: '#1d4ed8', border: '1.5px solid #93c5fd', borderRadius: 8, fontWeight: 600, textDecoration: 'none', background: '#fff' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
                          onMouseLeave={e => e.currentTarget.style.background = '#fff'}>Chi tiết</Link>
                        <button onClick={e => handleAddToCart(p, e)} style={{ flex: 1, padding: '7px 4px', textAlign: 'center', fontSize: 12, color: '#fff', background: '#2563eb', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
                          onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = '#1d4ed8'}
                          onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = '#2563eb'}>Giỏ hàng</button>
                        <Link href={`/products/${p.id}`} style={{ flex: 1, padding: '7px 4px', textAlign: 'center', fontSize: 12, color: '#fff', background: 'linear-gradient(90deg,#f97316,#ef4444)', borderRadius: 8, fontWeight: 700, textDecoration: 'none' }}>Mua ngay</Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {pagination && pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32, flexWrap: 'wrap' }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid #93c5fd', background: page === 1 ? '#f0f4ff' : '#fff', color: page === 1 ? '#93c5fd' : '#1d4ed8', cursor: page === 1 ? 'default' : 'pointer', fontWeight: 600 }}> Trước</button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(n => (<button key={n} onClick={() => setPage(n)} style={{ padding: '8px 14px', borderRadius: 8, border: '1.5px solid', borderColor: page === n ? '#1d4ed8' : '#93c5fd', background: page === n ? '#1d4ed8' : '#fff', color: page === n ? '#fff' : '#1d4ed8', cursor: 'pointer', fontWeight: 700 }}>{n}</button>))}
              <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages} style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid #93c5fd', background: page === pagination.totalPages ? '#f0f4ff' : '#fff', color: page === pagination.totalPages ? '#93c5fd' : '#1d4ed8', cursor: page === pagination.totalPages ? 'default' : 'pointer', fontWeight: 600 }}>Sau </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Đang tải sản phẩm...</div>}>
      <ProductsContent />
    </Suspense>
  );
}