'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '../components/Header';
import ChatWidget from '../components/ChatWidget';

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

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

export default function CheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderCode, setOrderCode] = useState('');

  // Form states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');

  // Random Voucher & Discount states
  const [randomVoucher, setRandomVoucher] = useState<any>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [discount, setDiscount] = useState(0);
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [voucherMsg, setVoucherMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchCartAndUser = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth');
      return;
    }

    // Load pre-filled user info
    try {
      const userRaw = localStorage.getItem('user');
      if (userRaw) {
        const u = JSON.parse(userRaw);
        setFullName(u.ho_ten || '');
        setEmail(u.email || '');
        setPhone(u.so_dien_thoai || u.dien_thoai || '');
        setAddress(u.dia_chi || '');
      }
    } catch { /* ignore */ }

    // Load cart
    try {
      const res = await fetch('/api/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data?.items) {
        const mapped = json.data.items.map((item: any) => {
          const slug = item.san_pham?.danh_muc?.[0]?.slug || '';
          return {
            id: item.id,
            name: item.san_pham?.ten || 'Sản phẩm',
            emoji: CATEGORY_EMOJI[slug] || '',
            price: Number(item.gia_tai_thoi_diem),
            quantity: item.so_luong,
          };
        });
        setItems(mapped);
      }
    } catch (err) {
      console.error('Checkout cart loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Tải Voucher ngẫu nhiên cho phiên thanh toán
  const fetchRandomVoucher = async () => {
    try {
      const res = await fetch('/api/promotions/random');
      const json = await res.json();
      if (json.success && json.data) {
        setRandomVoucher(json.data);
      }
    } catch (err) {
      console.error('Failed to load random voucher:', err);
    }
  };

  useEffect(() => {
    fetchCartAndUser();
    fetchRandomVoucher();
  }, []);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal >= 500000 ? 0 : 30000;
  const total = Math.max(0, subtotal - discount + shipping);
  const totalQty = items.reduce((s, i) => s + i.quantity, 0);

  // Áp dụng mã giảm giá
  const handleApplyVoucher = async (codeToApply?: string) => {
    const code = (codeToApply || voucherCode).trim().toUpperCase();
    if (!code) {
      setVoucherMsg({ type: 'error', text: 'Vui lòng nhập mã voucher' });
      return;
    }

    setApplyingVoucher(true);
    setVoucherMsg(null);

    try {
      const res = await fetch('/api/promotions/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ma_code: code, cart_total: subtotal }),
      });
      const json = await res.json();

      if (json.success && json.data) {
        setAppliedPromo(json.data);
        setDiscount(json.data.discount_amount);
        setVoucherCode(code);
        setVoucherMsg({ type: 'success', text: `Áp dụng thành công: Giảm ${fmt(json.data.discount_amount)}` });
      } else {
        setDiscount(0);
        setAppliedPromo(null);
        setVoucherMsg({ type: 'error', text: json.message || 'Mã voucher không hợp lệ' });
      }
    } catch (err) {
      setVoucherMsg({ type: 'error', text: 'Lỗi kết nối máy chủ' });
    } finally {
      setApplyingVoucher(false);
    }
  };

  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth');
      return;
    }

    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      alert('Vui lòng điền đầy đủ Họ tên, Số điện thoại và Địa chỉ nhận hàng!');
      return;
    }

    setShowConfirmModal(true);
  };

  const executePlaceOrder = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth');
      return;
    }

    setIsPlacingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          thong_tin_giao_hang: {
            ho_ten: fullName.trim(),
            dien_thoai: phone.trim(),
            email: email.trim(),
            dia_chi: address.trim(),
            ghi_chu: notes.trim()
          },
          phuong_thuc_thanh_toan: paymentMethod,
          ma_giam_gia: appliedPromo?.ma_code || null,
          so_tien_giam: discount
        })
      });
      const json = await res.json();
      if (json.success) {
        setOrderCode(json.data?.ma_don_hang || '');
        setOrderPlaced(true);
        setShowConfirmModal(false);
      } else {
        alert(json.message || 'Đặt hàng thất bại, vui lòng thử lại.');
      }
    } catch (err) {
      alert('Lỗi kết nối máy chủ');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#fff', color: '#1e3a5f' }}>
        <Header cartCount={0} />
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
          Đang tải thông tin thanh toán...
        </div>
      </div>
    );
  }

  if (items.length === 0 && !orderPlaced) {
    return (
      <div style={{ minHeight: '100vh', background: '#fff', color: '#1e3a5f' }}>
        <Header cartCount={0} />
        <div style={{ textAlign: 'center', padding: 80 }}>
          <h2>Giỏ hàng của bạn đang trống!</h2>
          <Link href="/products" style={{ display: 'inline-block', marginTop: 20, color: '#1d4ed8', fontWeight: 600 }}>
            Quay lại cửa hàng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fbff', color: '#1e3a5f' }}>
      <ChatWidget />
      <Header cartCount={orderPlaced ? 0 : totalQty} />

      <div className="max-w-[1200px] mx-auto px-5 py-5 pb-10">
        <div style={{ fontSize: 13, color: '#6b9fd4', marginBottom: 18 }}>
          <Link href="/" style={{ color: '#6b9fd4', textDecoration: 'none' }}>Trang chủ</Link>
          {' / '}
          <Link href="/cart" style={{ color: '#6b9fd4', textDecoration: 'none' }}>Giỏ hàng</Link>
          {' / '}
          <span style={{ color: '#1e3a5f', fontWeight: 700 }}>Thanh toán</span>
        </div>

        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#1e3a8a', margin: '0 0 20px' }}>Thanh toán đơn hàng</h1>

        {orderPlaced ? (
          /* Success Screen */
          <div style={{ background: '#fff', border: '1.5px solid #a7f3d0', borderRadius: 16, padding: 40, textAlign: 'center', boxShadow: '0 4px 18px rgba(16,185,129,0.06)' }}>
            <h2 style={{ fontSize: 24, fontWeight: 850, color: '#10b981', margin: '0 0 8px' }}>Đặt hàng thành công!</h2>
            <p style={{ fontSize: 16, color: '#374151', margin: '0 0 12px' }}>
              Mã đơn hàng của bạn là: <strong style={{ color: '#1d4ed8', fontSize: 18 }}>{orderCode}</strong>
            </p>
            <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 24px' }}>
              Đơn hàng của bạn đã được tiếp nhận và đang ở trạng thái <strong>Chờ xử lý</strong>. Cảm ơn bạn đã tin tưởng mua sắm tại Tường PC Solutions!
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <Link href="/orders" style={{ padding: '12px 24px', background: '#1d4ed8', color: '#fff', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
                Xem đơn hàng của tôi
              </Link>
              <Link href="/products" style={{ padding: '12px 24px', background: '#eff6ff', border: '1.5px solid #bfdbfe', color: '#1d4ed8', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleOpenConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Cột trái: Thông tin nhận hàng & Phương thức thanh toán */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              
              {/* Card 1: Thông tin nhận hàng */}
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 20, padding: 24, boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
                  <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#1d4ed8', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800 }}>1</span>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1e3a8a' }}>Thông tin người nhận</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: 13, color: '#334155' }}>Họ và tên *</label>
                    <input value={fullName} onChange={e => setFullName(e.target.value)} required placeholder="Nguyễn Văn A" style={inputStyle} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: 13, color: '#334155' }}>Số điện thoại *</label>
                    <input value={phone} onChange={e => setPhone(e.target.value)} required placeholder="09xxxxxxxx" style={inputStyle} />
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: 13, color: '#334155' }}>Email (Nhận thông báo đơn hàng)</label>
                  <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="email@example.com" style={inputStyle} />
                </div>

                <div style={{ marginTop: 14 }}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: 13, color: '#334155' }}>Địa chỉ nhận hàng *</label>
                  <input value={address} onChange={e => setAddress(e.target.value)} required placeholder="Số nhà, tên đường, phường/xã, quận/huyện..." style={inputStyle} />
                </div>

                <div style={{ marginTop: 14 }}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: 13, color: '#334155' }}>Ghi chú đơn hàng (Tùy chọn)</label>
                  <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Yêu cầu đặc biệt về thời gian nhận hàng hoặc đóng gói..." style={{ ...inputStyle, resize: 'vertical', minHeight: 70 }} />
                </div>
              </div>

              {/* Card 2: Phương thức thanh toán */}
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 20, padding: 24, boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
                  <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#1d4ed8', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800 }}>2</span>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1e3a8a' }}>Phương thức thanh toán</h2>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { key: 'cod', name: 'Thanh toán khi nhận hàng (COD)', desc: 'Thanh toán tiền mặt cho nhân viên giao hàng khi nhận sản phẩm' },
                    { key: 'bank', name: 'Chuyển khoản ngân hàng (QR Code)', desc: 'Quét mã QR chuyển khoản nhanh 24/7 sau khi đặt hàng' },
                    { key: 'momo', name: 'Ví điện tử MoMo', desc: 'Thanh toán an toàn, tiện lợi qua ứng dụng MoMo' },
                  ].map((method) => {
                    const isSelected = paymentMethod === method.key;
                    return (
                      <label
                        key={method.key}
                        onClick={() => setPaymentMethod(method.key)}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          background: isSelected ? '#eff6ff' : '#f8fafc',
                          border: isSelected ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                          borderRadius: 12,
                          padding: '14px 16px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          boxShadow: isSelected ? '0 2px 8px rgba(37,99,235,0.08)' : 'none'
                        }}
                      >
                        <input
                          type="radio"
                          name="payment"
                          checked={isSelected}
                          onChange={() => setPaymentMethod(method.key)}
                          style={{ marginTop: 3, accentColor: '#2563eb' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, color: isSelected ? '#1e3a8a' : '#334155' }}>
                            {method.name}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                            {method.desc}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Cột phải: Tóm tắt đơn hàng & Tổng thanh toán */}
            <div className="lg:col-span-5 flex flex-col gap-6 sticky top-[90px]">
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 20, padding: 24, boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
                
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#1d4ed8', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800 }}>3</span>
                    <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1e3a8a' }}>Đơn hàng ({totalQty} món)</h2>
                  </div>
                  <Link href="/cart" style={{ fontSize: 12, color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
                    Sửa giỏ hàng
                  </Link>
                </div>

                {/* Danh sách món hàng */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 220, overflowY: 'auto', paddingRight: 4, marginBottom: 16 }}>
                  {items.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, paddingBottom: 8, borderBottom: '1px dashed #f1f5f9' }}>
                      <div style={{ minWidth: 0, flex: 1, paddingRight: 10 }}>
                        <div style={{ fontWeight: 600, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.name}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {fmt(item.price)} × <span style={{ color: '#2563eb', fontWeight: 700 }}>{item.quantity}</span>
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                        {fmt(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Voucher ngẫu nhiên gợi ý (Duy nhất 1 khung đẹp mắt) */}
                {randomVoucher && (
                  <div style={{
                    background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                    border: '1.5px dashed #f59e0b',
                    borderRadius: 12,
                    padding: '12px 14px',
                    marginBottom: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10
                  }}>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        🎁 Voucher quà tặng dành cho bạn
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#78350f', marginTop: 2 }}>
                        Mã: <span style={{ background: '#fff', padding: '2px 6px', borderRadius: 4, color: '#b45309', border: '1px solid #fcd34d' }}>{randomVoucher.ma_code}</span>
                        {randomVoucher.phan_tram_giam ? ` (-${randomVoucher.phan_tram_giam}%)` : randomVoucher.so_tien_giam ? ` (-${fmt(randomVoucher.so_tien_giam)})` : ''}
                      </div>
                      <div style={{ fontSize: 11, color: '#a16207', marginTop: 2 }}>
                        {randomVoucher.ten_chuong_trinh}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setVoucherCode(randomVoucher.ma_code);
                        handleApplyVoucher(randomVoucher.ma_code);
                      }}
                      style={{
                        background: '#b45309',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 8,
                        padding: '7px 12px',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 6px rgba(180,83,9,0.2)'
                      }}
                    >
                      Dùng ngay
                    </button>
                  </div>
                )}

                {/* Nhập mã Voucher thủ công */}
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                    Mã khuyến mãi / Giảm giá
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={e => setVoucherCode(e.target.value.toUpperCase())}
                      placeholder="Nhập mã voucher..."
                      style={{ ...inputStyle, textTransform: 'uppercase', flex: 1, fontSize: 13, padding: '8px 12px' }}
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyVoucher()}
                      disabled={applyingVoucher || !voucherCode.trim()}
                      style={{
                        background: '#1e3a8a',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 10,
                        padding: '0 16px',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {applyingVoucher ? '...' : 'Áp dụng'}
                    </button>
                  </div>
                  {voucherMsg && (
                    <div style={{
                      fontSize: 12,
                      marginTop: 6,
                      color: voucherMsg.type === 'success' ? '#16a34a' : '#dc2626',
                      fontWeight: 600
                    }}>
                      {voucherMsg.text}
                    </div>
                  )}
                </div>

                {/* Bảng tính tiền */}
                <div style={{ borderTop: '1.5px solid #f1f5f9', paddingTop: 14, marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#475569', marginBottom: 8 }}>
                    <span>Tạm tính</span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{fmt(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8, color: '#16a34a', fontWeight: 700 }}>
                      <span>Giảm giá ({appliedPromo?.ma_code})</span>
                      <span>-{fmt(discount)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#475569', marginBottom: 12 }}>
                    <span>Phí vận chuyển</span>
                    <span style={{ fontWeight: 600, color: shipping === 0 ? '#16a34a' : '#0f172a' }}>
                      {shipping === 0 ? 'Miễn phí' : fmt(shipping)}
                    </span>
                  </div>
                  <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Tổng thanh toán</span>
                    <span style={{ fontSize: 22, fontWeight: 900, color: '#1d4ed8' }}>{fmt(total)}</span>
                  </div>
                </div>

                {/* Nút thanh toán */}
                <button
                  type="submit"
                  disabled={isPlacingOrder}
                  style={{
                    width: '100%',
                    border: 'none',
                    background: isPlacingOrder ? '#94a3b8' : 'linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)',
                    color: '#fff',
                    borderRadius: 12,
                    padding: '14px 18px',
                    fontSize: 16,
                    fontWeight: 800,
                    cursor: isPlacingOrder ? 'not-allowed' : 'pointer',
                    boxShadow: isPlacingOrder ? 'none' : '0 6px 20px rgba(37,99,235,0.3)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isPlacingOrder ? 'Đang xử lý...' : 'Tiến hành đặt hàng'}
                </button>
              </div>
            </div>

          </form>
        )}
      </div>

      {/* Modal Xác nhận đơn hàng & Thanh toán */}
      {showConfirmModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16,
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 20,
            maxWidth: 520,
            width: '100%',
            padding: '24px 28px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            border: '1px solid #e2e8f0',
          }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 800, color: '#1e3a8a', textAlign: 'center' }}>
              Xác nhận đơn hàng & Thanh toán
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b', textAlign: 'center' }}>
              Vui lòng kiểm tra lại thông tin nhận hàng và tổng thanh toán trước khi xác nhận đặt hàng.
            </p>

            <div style={{ background: '#f8fafc', borderRadius: 14, padding: '16px 18px', border: '1px solid #e2e8f0', fontSize: 13, marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#64748b' }}>Người nhận:</span>
                <strong style={{ color: '#0f172a' }}>{fullName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#64748b' }}>Số điện thoại:</span>
                <strong style={{ color: '#0f172a' }}>{phone}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#64748b' }}>Địa chỉ nhận:</span>
                <strong style={{ color: '#0f172a', textAlign: 'right', maxWidth: '65%' }}>{address}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#64748b' }}>Hình thức thanh toán:</span>
                <strong style={{ color: '#2563eb' }}>
                  {paymentMethod === 'cod' ? 'Thanh toán khi nhận hàng (COD)' : 'Chuyển khoản / Thẻ ngân hàng'}
                </strong>
              </div>
              {appliedPromo && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ color: '#64748b' }}>Voucher giảm giá:</span>
                  <strong style={{ color: '#16a34a' }}>{appliedPromo.ma_code} (-{fmt(discount)})</strong>
                </div>
              )}
              <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: 10, marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Tổng thanh toán:</span>
                <span style={{ fontSize: 18, fontWeight: 900, color: '#1d4ed8' }}>{fmt(total)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isPlacingOrder}
                style={{
                  flex: 1,
                  background: '#f1f5f9',
                  color: '#475569',
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  padding: '12px',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer'
                }}
              >
                Kiểm tra lại
              </button>
              <button
                type="button"
                onClick={executePlaceOrder}
                disabled={isPlacingOrder}
                style={{
                  flex: 1.3,
                  background: isPlacingOrder ? '#93c5fd' : 'linear-gradient(90deg, #1d4ed8, #2563eb)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 10,
                  padding: '12px',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: isPlacingOrder ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 14px rgba(37,99,235,0.3)'
                }}
              >
                {isPlacingOrder ? 'Đang gửi đơn...' : 'Xác nhận đặt hàng'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  border: '1.5px solid #bfdbfe',
  background: '#fff',
  borderRadius: 10,
  padding: '11px 12px',
  fontSize: 14,
  color: '#1e3a5f',
  outline: 'none',
  boxSizing: 'border-box',
};
