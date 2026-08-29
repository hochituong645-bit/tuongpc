'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  ArrowRight, 
  ArrowLeft,
  Tag, 
  Check, 
  AlertCircle
} from 'lucide-react';
import Header from '../components/Header';
import ChatWidget from '../components/ChatWidget';

interface CartItem {
  id: string;
  san_pham_id: string;
  phien_ban_id: string | null;
  name: string;
  brand: string;
  price: number;
  quantity: number;
  imgUrl?: string;
}

const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);
const FREESHIP_THRESHOLD = 500000;

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [removingId, setRemovingId] = useState<string | null>(null);

  const fetchCart = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setIsLoggedIn(false);
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const mapped = guestCart.map((item: any) => ({
        id: item.id,
        san_pham_id: item.san_pham_id,
        phien_ban_id: item.phien_ban_id,
        name: item.san_pham?.ten || 'Sản phẩm',
        brand: item.san_pham?.thuong_hieu || 'Chính hãng',
        price: Number(item.gia_tai_thoi_diem) || 0,
        quantity: item.so_luong || 1,
        imgUrl: item.san_pham?.anh_san_pham?.[0]?.url
      }));
      setItems(mapped);
      setLoading(false);
      return;
    }
    setIsLoggedIn(true);
    try {
      const res = await fetch('/api/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data?.items) {
        const mapped = json.data.items.map((item: any) => ({
          id: item.id,
          san_pham_id: item.san_pham_id,
          phien_ban_id: item.phien_ban_id,
          name: item.san_pham?.ten || 'Sản phẩm',
          brand: item.san_pham?.thuong_hieu || 'Chính hãng',
          price: Number(item.gia_tai_thoi_diem) || 0,
          quantity: item.so_luong || 1,
          imgUrl: item.san_pham?.anh_san_pham?.[0]?.url
        }));
        setItems(mapped);
      }
    } catch (err) {
      console.error('Failed to fetch cart', err);
    } finally {
      setLoading(false);
    }
  };

  const [randomVoucher, setRandomVoucher] = useState<any>(null);

  useEffect(() => {
    fetchCart();
    fetch('/api/promotions/random')
      .then(r => r.json())
      .then(d => { if (d.success && d.data) setRandomVoucher(d.data); })
      .catch(() => {});
  }, []);

  const updateQty = async (id: string, currentQty: number, delta: number) => {
    const newQty = currentQty + delta;
    if (newQty < 1) return;

    const token = localStorage.getItem('token');
    if (!token) {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const updated = guestCart.map((item: any) => {
        if (item.id === id) {
          item.so_luong = newQty;
        }
        return item;
      });
      localStorage.setItem('guestCart', JSON.stringify(updated));
      fetchCart();
      return;
    }

    try {
      const res = await fetch(`/api/cart/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ so_luong: newQty })
      });
      const json = await res.json();
      if (json.success) {
        setItems(prev => prev.map(item =>
          item.id === id ? { ...item, quantity: newQty } : item
        ));
      }
    } catch (err) {
      console.error('Failed to update quantity', err);
    }
  };

  const removeItem = async (id: string) => {
    setRemovingId(id);
    const token = localStorage.getItem('token');
    if (!token) {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const updated = guestCart.filter((item: any) => item.id !== id);
      localStorage.setItem('guestCart', JSON.stringify(updated));
      fetchCart();
      setRemovingId(null);
      return;
    }

    try {
      const res = await fetch(`/api/cart/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        setTimeout(() => {
          setItems(prev => prev.filter(i => i.id !== id));
          setRemovingId(null);
        }, 150);
      }
    } catch (err) {
      console.error('Failed to remove item', err);
      setRemovingId(null);
    }
  };

  const handleClearCart = async () => {
    if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ sản phẩm khỏi giỏ hàng?')) return;

    const token = localStorage.getItem('token');
    if (!token) {
      localStorage.removeItem('guestCart');
      setItems([]);
      return;
    }

    try {
      const res = await fetch('/api/cart/clear', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        setItems([]);
      }
    } catch (err) {
      console.error('Failed to clear cart', err);
    }
  };

  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleCoupon = async (codeToUse?: string) => {
    const code = (codeToUse || coupon).trim().toUpperCase();
    setCouponError('');
    if (!code) {
      setCouponError('Vui lòng nhập mã ưu đãi');
      return;
    }
    setApplyingCoupon(true);
    try {
      const res = await fetch('/api/promotions/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ma_code: code, cart_total: subtotal }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setAppliedPromo(json.data);
        setDiscountAmount(json.data.discount_amount);
        setCouponApplied(true);
        setCoupon(code);
      } else {
        setCouponApplied(false);
        setAppliedPromo(null);
        setDiscountAmount(0);
        setCouponError(json.message || 'Mã giảm giá không hợp lệ hoặc đã hết hạn');
      }
    } catch {
      setCouponError('Lỗi kết nối máy chủ');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = couponApplied ? discountAmount : 0;
  const isFreeShip = subtotal >= FREESHIP_THRESHOLD;
  const shipping = items.length === 0 ? 0 : isFreeShip ? 0 : 30000;
  const total = Math.max(0, subtotal - discount + shipping);
  const totalQty = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#1e293b', fontFamily: "'Inter', sans-serif" }}>
      <ChatWidget />
      <Header cartCount={totalQty} />

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 16px' }}>
        {/* Breadcrumb */}
        <div style={{ fontSize: 13, color: '#64748b', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Link href="/" style={{ color: '#64748b', textDecoration: 'none' }}>Trang chủ</Link>
          <span>/</span>
          <span style={{ color: '#0f172a', fontWeight: 600 }}>Giỏ hàng</span>
        </div>

        {loading ? (
          <div style={{ padding: '80px 20px', textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            Đang tải dữ liệu giỏ hàng...
          </div>
        ) : items.length === 0 ? (
          /* Empty State */
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '60px 24px', textAlign: 'center', maxWidth: 500, margin: '40px auto', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 64, height: 64, margin: '0 auto 16px', background: '#f1f5f9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
              <ShoppingBag size={32} />
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
              Giỏ hàng của bạn đang trống
            </h2>
            <p style={{ fontSize: 14, color: '#64748b', marginBottom: 24 }}>
              Bạn chưa có sản phẩm nào trong giỏ hàng.
            </p>
            <Link
              href="/products"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 24px', background: '#2563eb', color: '#ffffff', fontWeight: 600, fontSize: 14, borderRadius: 8, textDecoration: 'none', transition: 'background 0.2s' }}
            >
              <span>Mua sắm ngay</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
            {/* LEFT: Products List */}
            <div style={{ minWidth: 0, width: '100%' }}>
            
            {/* Header Box */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Giỏ hàng <span style={{ color: '#2563eb', fontWeight: 800 }}>({totalQty} sản phẩm)</span>
              </h1>

              <button
                onClick={handleClearCart}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#dc2626'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.color = '#dc2626'; }}
              >
                <Trash2 size={13} />
                <span>Xóa tất cả</span>
              </button>
            </div>

            {/* Table Column Titles */}
            <div className="hidden sm:grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) 120px 120px 130px 44px', padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <span>Sản phẩm</span>
              <span style={{ textAlign: 'right' }}>Đơn giá</span>
              <span style={{ textAlign: 'center' }}>Số lượng</span>
              <span style={{ textAlign: 'right' }}>Thành tiền</span>
              <span />
            </div>

            {/* Items Card List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:grid"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    padding: '16px',
                    gridTemplateColumns: 'minmax(0, 1fr) 120px 120px 130px 44px',
                    alignItems: 'center',
                    gap: 12,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    opacity: removingId === item.id ? 0.3 : 1,
                    transition: 'opacity 0.2s'
                  }}
                >
                  {/* 1. Product details (Name + Image + Brand) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, width: '100%' }}>
                    <div style={{ width: 68, height: 68, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 4, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      {item.imgUrl ? (
                        <img src={item.imgUrl} alt={item.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>Ảnh sản phẩm</span>
                      )}
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', display: 'block', marginBottom: 3, letterSpacing: 0.5 }}>
                        {item.brand}
                      </span>
                      <Link
                        href={`/products/${item.san_pham_id}`}
                        style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', textDecoration: 'none', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.45, wordBreak: 'break-word' }}
                        title={item.name}
                        onMouseEnter={e => e.currentTarget.style.color = '#2563eb'}
                        onMouseLeave={e => e.currentTarget.style.color = '#0f172a'}
                      >
                        {item.name}
                      </Link>
                    </div>
                  </div>

                  {/* 2. Unit Price */}
                  <div style={{ textAlign: 'right', fontSize: 13, fontWeight: 600, color: '#475569' }}>
                    {fmt(item.price)}
                  </div>

                  {/* 3. Quantity Stepper */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', border: '1.5px solid #cbd5e1', borderRadius: 8, background: '#f8fafc', overflow: 'hidden' }}>
                      <button
                        onClick={() => updateQty(item.id, item.quantity, -1)}
                        disabled={item.quantity <= 1}
                        style={{ width: 30, height: 30, border: 'none', background: 'transparent', color: '#334155', cursor: item.quantity <= 1 ? 'not-allowed' : 'pointer', opacity: item.quantity <= 1 ? 0.3 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        aria-label="Giảm"
                      >
                        <Minus size={12} strokeWidth={2.5} />
                      </button>
                      <span style={{ width: 34, textAlign: 'center', fontSize: 13, fontWeight: 700, color: '#0f172a', userSelect: 'none' }}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQty(item.id, item.quantity, 1)}
                        style={{ width: 30, height: 30, border: 'none', background: 'transparent', color: '#334155', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        aria-label="Tăng"
                      >
                        <Plus size={12} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>

                  {/* 4. Subtotal */}
                  <div style={{ textAlign: 'right', fontSize: 15, fontWeight: 800, color: '#1d4ed8' }}>
                    {fmt(item.price * item.quantity)}
                  </div>

                  {/* 5. Trash button */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button
                      onClick={() => removeItem(item.id)}
                      style={{ width: 32, height: 32, border: '1px solid #fee2e2', background: '#fff5f5', color: '#ef4444', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                      title="Xóa sản phẩm"
                      onMouseEnter={e => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = '#fff5f5'; e.currentTarget.style.color = '#ef4444'; }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

              {/* Continue Link */}
              <div style={{ marginTop: 14 }}>
                <Link
                  href="/products"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}
                >
                  <ArrowLeft size={14} />
                  <span>Tiếp tục mua sắm</span>
                </Link>
              </div>
            </div>

            {/* RIGHT: Order Summary Card (takes 35% on desktop) */}
            <div style={{ flex: '1 1 35%', minWidth: 300, position: 'sticky', top: 20 }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20, boxShadow: '0 2px 4px rgba(0,0,0,0.04)' }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 16px', paddingBottom: 12, borderBottom: '1px solid #f1f5f9' }}>
                  Tóm tắt đơn hàng
                </h2>

                {/* Breakdown Rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: '#475569', marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tạm tính</span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{fmt(subtotal)}</span>
                  </div>

                  {couponApplied && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                      <span>Mã giảm giá (SALE40)</span>
                      <span style={{ fontWeight: 700 }}>-{fmt(discount)}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Phí vận chuyển</span>
                    <span style={{ fontWeight: 600, color: shipping === 0 ? '#16a34a' : '#0f172a' }}>
                      {shipping === 0 ? 'Miễn phí' : fmt(shipping)}
                    </span>
                  </div>
                </div>

                {/* Coupon Section */}
                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 14, marginBottom: 16 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#334155', display: 'block', marginBottom: 6 }}>
                    Mã giảm giá
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      value={coupon}
                      onChange={(e) => { setCoupon(e.target.value); setCouponError(''); }}
                      placeholder="Nhập mã ưu đãi..."
                      style={{ flex: 1, minWidth: 0, padding: '8px 12px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 8, background: '#f8fafc', color: '#0f172a', outline: 'none', textTransform: 'uppercase' }}
                      onKeyDown={(e) => e.key === 'Enter' && handleCoupon()}
                    />
                    <button
                      onClick={() => handleCoupon()}
                      disabled={applyingCoupon}
                      style={{ padding: '8px 14px', background: '#0f172a', color: '#ffffff', fontSize: 12, fontWeight: 700, borderRadius: 8, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}
                    >
                      {applyingCoupon ? 'Đang áp dụng...' : 'Áp dụng'}
                    </button>
                  </div>

                  {couponError && (
                    <p style={{ fontSize: 11, color: '#dc2626', margin: '6px 0 0', fontWeight: 500 }}>{couponError}</p>
                  )}
                  {couponApplied && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, padding: '8px 10px', marginTop: 8 }}>
                      <span style={{ fontSize: 12, color: '#065f46', fontWeight: 600 }}>
                        ✓ {appliedPromo?.ten_chuong_trinh || 'Đã áp dụng mã'}: -{fmt(discountAmount)}
                      </span>
                      <button
                        onClick={() => { setCouponApplied(false); setAppliedPromo(null); setDiscountAmount(0); setCoupon(''); }}
                        style={{ fontSize: 11, color: '#dc2626', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                      >
                        Hủy mã
                      </button>
                    </div>
                  )}

                  {/* Random Voucher Suggestion */}
                  {!couponApplied && randomVoucher && (
                    <div style={{
                      background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                      border: '1px dashed #f59e0b',
                      borderRadius: 8,
                      padding: '8px 10px',
                      marginTop: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8
                    }}>
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>
                          🎁 Voucher quà tặng cho bạn
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#78350f', marginTop: 1 }}>
                          Mã: <span style={{ background: '#fff', padding: '1px 5px', borderRadius: 4, color: '#b45309', border: '1px solid #fcd34d' }}>{randomVoucher.ma_code}</span>
                          {randomVoucher.phan_tram_giam ? ` (-${randomVoucher.phan_tram_giam}%)` : randomVoucher.so_tien_giam ? ` (-${fmt(randomVoucher.so_tien_giam)})` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCoupon(randomVoucher.ma_code);
                          handleCoupon(randomVoucher.ma_code);
                        }}
                        style={{
                          background: '#b45309',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 6,
                          padding: '4px 10px',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        Áp dụng
                      </button>
                    </div>
                  )}
                </div>

                {/* Total */}
                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Tổng thanh toán</span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: '#2563eb' }}>
                    {fmt(total)}
                  </span>
                </div>

                {/* Checkout CTA Button */}
                <Link
                  href="/checkout"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    width: '100%',
                    padding: '12px 0',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontSize: 14,
                    fontWeight: 700,
                    borderRadius: 10,
                    textDecoration: 'none',
                    textAlign: 'center',
                    boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#1d4ed8')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#2563eb')}
                >
                  <span>Tiến hành thanh toán</span>
                  <ArrowRight size={16} />
                </Link>

                <p style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', margin: '12px 0 0' }}>
                  Hàng chính hãng 100% · Đổi trả trong 30 ngày
                </p>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
