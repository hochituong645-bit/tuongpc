'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Header from '../../components/Header';
import ChatWidget from '../../components/ChatWidget';

const CATEGORY_EMOJI: Record<string, string> = {
  'may-tinh': '',
  'laptop': '',
  'man-hinh': '️',
  'ban-phim': '️',
  'tai-nghe': '',
  'chuot': '️',
  'linh-kien': '',
  'phu-kien': '',
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [adding, setAdding] = useState(false);
  const [similarProducts, setSimilarProducts] = useState<any[]>([]);

  // State to hold active thumbnail image
  const [selectedImg, setSelectedImg] = useState<string>('');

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

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${params.id}`);
      const json = await res.json();
      if (json.success && json.data) {
        setProduct(json.data);
        const mainImg = json.data.anh_san_pham?.[0]?.url || '';
        setSelectedImg(mainImg);

        // Fetch similar / recommended products
        let list: any[] = [];
        const catSlug = json.data.danh_muc?.[0]?.slug;
        if (catSlug) {
          try {
            const simRes = await fetch(`/api/products?danh_muc=${catSlug}&limit=10`);
            const simJson = await simRes.json();
            if (simJson.success && simJson.data) {
              list = simJson.data.filter((p: any) => p.id !== json.data.id);
            }
          } catch (e) {
            console.error('Error fetching by category', e);
          }
        }

        // Fallback: Nếu không đủ 5 sản phẩm cùng danh mục, lấy thêm sản phẩm khác
        if (list.length < 5) {
          try {
            const fallbackRes = await fetch('/api/products?limit=10');
            const fallbackJson = await fallbackRes.json();
            if (fallbackJson.success && fallbackJson.data) {
              const more = fallbackJson.data.filter((p: any) => p.id !== json.data.id && !list.some(x => x.id === p.id));
              list = [...list, ...more];
            }
          } catch (e) {
            console.error('Error fetching fallback products', e);
          }
        }

        setSimilarProducts(list.slice(0, 5));
      } else {
        setError(json.message || 'Không tìm thấy sản phẩm');
      }
    } catch {
      setError('Lỗi kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProduct();
    fetchCartCount();
  }, [params.id]);

  const handleAddToCart = async () => {
    setAdding(true);
    const token = localStorage.getItem('token');
    if (!token) {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const phien_ban_id = product.phien_ban?.[0]?.id || null;
      
      const existing = guestCart.find((item: any) => item.san_pham_id === product.id && item.phien_ban_id === phien_ban_id);
      if (existing) {
        existing.so_luong += 1;
      } else {
        guestCart.push({
          id: 'guest-' + Date.now(),
          san_pham_id: product.id,
          phien_ban_id: phien_ban_id,
          so_luong: 1,
          gia_tai_thoi_diem: product.gia,
          san_pham: product
        });
      }
      localStorage.setItem('guestCart', JSON.stringify(guestCart));
      alert('Đã thêm sản phẩm vào giỏ hàng!');
      fetchCartCount();
      setAdding(false);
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
          phien_ban_id: product.phien_ban?.[0]?.id || null,
          so_luong: 1
        })
      });
      const json = await res.json();
      if (json.success) {
        alert('Đã thêm sản phẩm vào giỏ hàng!');
        fetchCartCount();
      } else {
        alert(json.message || 'Thêm thất bại');
      }
    } catch {
      alert('Lỗi kết nối máy chủ');
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth');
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
          phien_ban_id: product.phien_ban?.[0]?.id || null,
          so_luong: 1
        })
      });
      const json = await res.json();
      if (json.success) {
        router.push('/cart');
      }
    } catch {
      router.push('/cart');
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#fff', color: '#1e3a5f' }}>
        <Header cartCount={cartCount} />
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
          Đang tải thông tin sản phẩm...
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div style={{ minHeight: '100vh', background: '#fff', color: '#1e3a5f' }}>
        <Header cartCount={cartCount} />
        <div style={{ textAlign: 'center', padding: 80 }}>
          <h2> {error || 'Không tìm thấy sản phẩm'}</h2>
          <Link href="/products" style={{ display: 'inline-block', marginTop: 20, color: '#1d4ed8', fontWeight: 600 }}>
            Quay lại cửa hàng
          </Link>
        </div>
      </div>
    );
  }

  const categorySlug = product.danh_muc?.[0]?.slug || '';
  const emoji = CATEGORY_EMOJI[categorySlug] || '';
  const isOutOfStock = product.phien_ban && product.phien_ban.length > 0
    ? product.phien_ban.reduce((sum: number, pb: any) => sum + (pb.ton_kho || 0), 0) === 0
    : false;

  // Build list of thumbnails: if product has multiple images, use them. Otherwise fallback to placeholders.
  const imageList = product.anh_san_pham && product.anh_san_pham.length > 0
    ? product.anh_san_pham.map((a: any) => a.url)
    : [];
  
  if (imageList.length === 0) {
    imageList.push('');
  }
  // If less than 3, add some close-up/angle helper placeholder images
  while (imageList.length < 3) {
    imageList.push(imageList[0]); // Duplicate primary image for angles
  }

  return (
    <div className="min-h-screen w-full" style={{ background: '#fff', color: '#1e3a5f' }}>
      <Header cartCount={cartCount} />
      <ChatWidget />

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 80px' }}>
        
        {/* Main Grid: Left Column (Image, Thumbs, Specs, Warranty) & Right Column (Brand, Info, Price, Actions) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 mt-3 items-start">
          
          {/*  LEFT COLUMN  */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            
            {/* Back to store button */}
            <div style={{ alignSelf: 'flex-start' }}>
              <Link
                href="/products"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#e2e8f0',
                  color: '#475569',
                  padding: '10px 18px',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#cbd5e1')}
                onMouseLeave={e => (e.currentTarget.style.background = '#e2e8f0')}
              >
                 Quay lại cửa hàng
              </Link>
            </div>

            {/* Main Product Image Container */}
            <div style={{
              background: '#eff6ff',
              border: '1.5px solid #dbeafe',
              borderRadius: 24,
              height: 380,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(30,58,138,0.04)'
            }}>
              {selectedImg ? (
                <img src={selectedImg} alt={product.ten} style={{ width: '90%', height: '90%', objectFit: 'contain' }} />
              ) : (
                <span style={{ fontSize: '6rem' }}>{emoji}</span>
              )}
            </div>

            {/* Thumbnail Strip */}
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
              {imageList.map((img: string, idx: number) => {
                const isActive = selectedImg === img;
                return (
                  <button
                    key={idx}
                    onClick={() => img && setSelectedImg(img)}
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 12,
                      border: isActive ? '2px solid #2563eb' : '1.5px solid #dbeafe',
                      background: '#fff',
                      padding: 4,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      transition: 'all 0.2s',
                      boxShadow: isActive ? '0 4px 12px rgba(37,99,235,0.15)' : 'none'
                    }}
                  >
                    {img ? (
                      <img src={img} alt={`Thumb ${idx}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <span style={{ fontSize: 24 }}>{emoji}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Specifications Section Box (Light grey rounded panel matching sketch) */}
            <div style={{
              background: '#f1f5f9',
              border: '1px solid #e2e8f0',
              borderRadius: 28,
              padding: '24px 28px',
              color: '#334155',
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 900, color: '#1e3a8a', margin: '0 0 16px', textAlign: 'center' }}>Thông số kỹ thuật</h3>
              {product.thong_so_ky_thuat ? (
                <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                  {product.thong_so_ky_thuat}
                </div>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, lineHeight: 1.5 }}>
                  <li>
                    <strong>Thông tin chung:</strong> Tên model, thương hiệu, mục đích sử dụng.
                  </li>
                  <li>
                    <strong>Kích thước & Vật lý:</strong> Kích thước (D x R x C), trọng lượng, chất liệu, màu sắc.
                  </li>
                  <li>
                    <strong>Hiệu năng & Vận hành:</strong> Công suất/dung lượng, điện áp (Input/Output), tốc độ, cổng kết nối.
                  </li>
                  <li>
                    <strong>Độ bền & Môi trường:</strong> Chuẩn chống nước/bụi (IP), nhiệt độ hoạt động, tuổi thọ.
                  </li>
                  <li>
                    <strong>Tiêu chuẩn & An toàn:</strong> Chứng nhận (ISO, CE, TCVN...), tính năng bảo vệ tự động.
                  </li>
                </ul>
              )}
            </div>

            {/* Warranty & Exchange Card Box */}
            <div style={{
              background: '#f8fafc',
              border: '1.5px solid #e2e8f0',
              borderRadius: 16,
              padding: '14px 20px',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#1e3a8a' }}>Bảo hành 12 tháng</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Có lỗi 30 ngày đầu 1 đổi 1</div>
            </div>

          </div>

          {/*  RIGHT COLUMN  */}
          <div className="flex flex-col gap-6 md:pt-12">
            
            {/* Header Line: Brand & Stock status */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px solid #f1f5f9', paddingBottom: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {product.thuong_hieu ? `Hãng: ${product.thuong_hieu}` : ''}
              </span>
              <span style={{ background: isOutOfStock ? '#fef2f2' : '#ecfdf5', color: isOutOfStock ? '#dc2626' : '#166534', fontSize: 12, fontWeight: 800, padding: '4px 12px', borderRadius: 8 }}>
                {isOutOfStock ? 'Hết hàng' : 'Còn hàng'}
              </span>
            </div>

            {/* Product Name */}
            <h1 style={{ fontSize: 28, fontWeight: 900, color: '#1e3a8a', margin: 0, lineHeight: 1.3 }}>
              {product.ten}
            </h1>

            {/* Product Brief Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#475569' }}>Thông tin cơ bản:</h4>
              <p style={{ fontSize: 14, color: '#64748b', margin: 0, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                {product.mo_ta_ngan || product.mo_ta || 'Không có mô tả chi tiết cho sản phẩm này.'}
              </p>
            </div>

            {/* Price Box */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: '16px 20px' }}>
              <div style={{ fontSize: 13, color: '#64748b' }}>Giá bán</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 4 }}>
                <span style={{ fontSize: 28, fontWeight: 900, color: '#1d4ed8' }}>
                  {formatCurrency(product.gia)}
                </span>
                {product.gia_goc && (
                  <span style={{ fontSize: 15, color: '#94a3b8', textDecoration: 'line-through' }}>
                    {formatCurrency(product.gia_goc)}
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons side-by-side */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock || adding}
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  background: '#fff',
                  color: isOutOfStock ? '#94a3b8' : '#2563eb',
                  border: '2px solid',
                  borderColor: isOutOfStock ? '#cbd5e1' : '#2563eb',
                  fontSize: 16,
                  fontWeight: 800,
                  cursor: isOutOfStock || adding ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseEnter={e => { if (!isOutOfStock) e.currentTarget.style.background = '#eff6ff'; }}
                onMouseLeave={e => { if (!isOutOfStock) e.currentTarget.style.background = '#fff'; }}
              >
                {adding ? 'Đang thêm...' : 'Giỏ Hàng'}
              </button>
              
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                style={{
                  padding: '14px 20px',
                  borderRadius: 12,
                  background: isOutOfStock ? '#cbd5e1' : 'linear-gradient(90deg, #ef4444, #f97316)',
                  color: '#fff',
                  border: 'none',
                  fontSize: 16,
                  fontWeight: 800,
                  cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                  boxShadow: isOutOfStock ? 'none' : '0 4px 16px rgba(239,68,68,0.3)',
                  transition: 'opacity 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseEnter={e => { if (!isOutOfStock) e.currentTarget.style.opacity = '0.9'; }}
                onMouseLeave={e => { if (!isOutOfStock) e.currentTarget.style.opacity = '1'; }}
              >
                Mua Ngay
              </button>
            </div>

          </div>

        </div>

        {/* Similar Products Section */}
        {similarProducts.length > 0 && (
          <div style={{ marginTop: 56, borderTop: '2px solid #f1f5f9', paddingTop: 36 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#1e3a8a', margin: 0 }}>
                Sản phẩm tương tự & Gợi ý cho bạn
              </h3>
              <Link href="/products" style={{ fontSize: 13, fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                Xem tất cả →
              </Link>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {similarProducts.map((item) => {
                const itemSlug = item.danh_muc?.[0]?.slug || '';
                const itemEmoji = CATEGORY_EMOJI[itemSlug] || '💻';
                const itemImg = item.anh_san_pham?.[0]?.url || item.anh_san_pham?.[0]?.url_anh;

                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 14,
                      padding: 12,
                      boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ height: 120, background: '#f8fafc', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 6 }}>
                      {itemImg ? (
                        <img src={itemImg} alt={item.ten} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span style={{ fontSize: '2rem' }}>{itemEmoji}</span>
                      )}
                    </div>
                    
                    <span style={{ color: '#2563eb', fontSize: '10px', textTransform: 'uppercase', fontWeight: 700, marginTop: 8 }}>
                      {item.thuong_hieu || ''}
                    </span>
                    
                    <h4 style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', margin: '3px 0 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: 32, lineHeight: 1.3 }}>
                      {item.ten}
                    </h4>

                    <div style={{ margin: '6px 0 10px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: '#2563eb' }}>
                        {formatCurrency(item.gia)}
                      </span>
                    </div>

                    <Link
                      href={`/products/${item.id}`}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '7px 0',
                        textAlign: 'center',
                        background: '#eff6ff',
                        color: '#2563eb',
                        border: '1px solid #bfdbfe',
                        borderRadius: 7,
                        textDecoration: 'none',
                        fontSize: 11,
                        fontWeight: 700,
                        transition: 'background 0.2s',
                        marginTop: 'auto'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#dbeafe'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = '#eff6ff'; }}
                    >
                      Chi tiết
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}