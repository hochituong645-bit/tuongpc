'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '../components/Header';
import ChatWidget from '../components/ChatWidget';

interface OrderItem {
  id: string;
  ten: string;
  so_luong: number;
  don_gia: number;
  thanh_tien: number;
  sku: string;
}

interface Order {
  id: string;
  ma_don_hang: string;
  trang_thai: 'cho_xu_ly' | 'dang_xu_ly' | 'dang_giao' | 'hoan_thanh' | 'da_huy';
  thong_tin_thanh_toan?: {
    phuong_thuc?: string;
    thong_tin_giao_hang?: {
      ho_ten?: string;
      dien_thoai?: string;
      email?: string;
      dia_chi?: string;
      ghi_chu?: string;
    };
  };
  items?: OrderItem[];
  tao_luc: string;
}

const STATUS_TEXT: Record<string, string> = {
  cho_xu_ly: 'Chờ xác nhận',
  dang_xu_ly: 'Đã xác nhận',
  dang_giao: 'Đang vận chuyển',
  hoan_thanh: 'Đã giao',
  da_huy: 'Đã hủy',
};

const STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  cho_xu_ly: { bg: '#fef3c7', color: '#d97706' }, // Amber
  dang_xu_ly: { bg: '#e0f2fe', color: '#0284c7' }, // Blue
  dang_giao: { bg: '#eff6ff', color: '#2563eb' }, // Royal Blue
  hoan_thanh: { bg: '#ecfdf5', color: '#059669' }, // Green
  da_huy: { bg: '#fef2f2', color: '#dc2626' }, // Red
};

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);

export default function OrdersPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.replace('/auth');
      return;
    }

    try {
      const res = await fetch('/api/orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data) {
        setOrders(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch orders', err);
    } finally {
      setLoading(false);
    }
  };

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

  const handleConfirmReceived = async (orderId: string) => {
    if (!window.confirm('Bạn có chắc chắn đã nhận được đơn hàng này?')) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/confirm`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        alert('Cảm ơn bạn đã xác nhận nhận hàng!');
        setOrders(orders.map(o => o.id === orderId ? { ...o, trang_thai: 'hoan_thanh' } : o));
      } else {
        alert(json.message || 'Lỗi xác nhận');
      }
    } catch (err) {
      alert('Lỗi kết nối máy chủ');
    }
  };

  const handleDeleteOrder = async (orderId: string, orderCode: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa đơn hàng "${orderCode}" không?`)) return;
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        alert('Đã xóa đơn hàng thành công!');
        setOrders(prev => prev.filter(o => o.id !== orderId));
      } else {
        alert(json.message || 'Lỗi khi xóa đơn hàng');
      }
    } catch (err) {
      alert('Lỗi kết nối máy chủ');
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchOrders();
    fetchCartCount();
  }, []);

  if (!mounted) return null;

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fbff', color: '#1e3a5f' }}>
        <Header cartCount={cartCount} />
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
          Đang tải danh sách đơn hàng...
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fbff', color: '#1e3a5f' }}>
      <ChatWidget />
      <Header cartCount={cartCount} />

      <main className="max-w-5xl mx-auto px-4 md:px-5 py-8 pb-20">
        <div style={{ background: '#fff', borderRadius: 20, padding: 28, boxShadow: '0 12px 30px rgba(15,23,42,0.04)', border: '1px solid #e2e8f0' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, color: '#1e3a8a' }}>Đơn hàng của tôi</h1>
              <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Xem lịch sử mua sắm và trạng thái đơn hàng của bạn</p>
            </div>
            <Link href="/products" style={{ display: 'inline-block', background: '#1d4ed8', color: '#fff', textDecoration: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 700, fontSize: 14 }}>
              Tiếp tục mua sắm
            </Link>
          </div>

          {orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: '#f8fbff', borderRadius: 16, border: '2px dashed #cbd5e1' }}>
              <div style={{ fontSize: 60, marginBottom: 16 }}></div>
              <h3 style={{ fontSize: 18, color: '#1e3a8a', margin: '0 0 6px' }}>Bạn chưa có đơn hàng nào</h3>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>Hãy chọn cho mình các linh kiện máy tính chất lượng nhất nhé!</p>
              <Link href="/products" style={{ color: '#1d4ed8', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                Khám phá sản phẩm ngay 
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {orders.map((order) => {
                const badge = STATUS_COLOR[order.trang_thai] || { bg: '#cbd5e1', color: '#1e293b' };
                const orderItems = order.items || [];
                const orderTotal = orderItems.reduce((sum, item) => sum + Number(item.thanh_tien), 0);

                return (
                  <div key={order.id} style={{ border: '1.5px solid #e2e8f0', borderRadius: 16, padding: 20, background: '#fff', boxShadow: '0 4px 12px rgba(30,58,138,0.02)' }}>
                    {/* Top Order Row */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px solid #f1f5f9', paddingBottom: 14, marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <span style={{ fontSize: 15, fontWeight: 800, color: '#1e3a8a' }}>
                          Mã đơn: <strong style={{ color: '#1d4ed8' }}>{order.ma_don_hang}</strong>
                        </span>
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>
                          {new Date(order.tao_luc).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <span style={{ background: badge.bg, color: badge.color, fontSize: 12, fontWeight: 800, padding: '4px 12px', borderRadius: 8 }}>
                          {STATUS_TEXT[order.trang_thai] || order.trang_thai}
                        </span>
                        {(order.trang_thai === 'dang_giao' || order.trang_thai === 'dang_xu_ly') && (
                          <button
                            onClick={() => handleConfirmReceived(order.id)}
                            style={{
                              background: '#059669', color: 'white', border: 'none', padding: '6px 14px',
                              borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                              boxShadow: '0 2px 6px rgba(5, 150, 105, 0.2)'
                            }}
                          >
                            Đã nhận được hàng
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteOrder(order.id, order.ma_don_hang)}
                          title="Xóa đơn hàng này"
                          style={{
                            background: '#fee2e2',
                            color: '#dc2626',
                            border: '1px solid #fca5a5',
                            padding: '6px 12px',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          Xóa đơn
                        </button>
                      </div>
                    </div>

                    {/* Order Details & Items */}
                    <div className="flex flex-col sm:grid sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-8 mt-4">
                      {/* Left: Items list */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {orderItems.map((item) => (
                          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <p style={{ margin: 0, fontWeight: 700, color: '#1e3a5f', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {item.ten}
                              </p>
                              <span style={{ fontSize: 12, color: '#94a3b8' }}>SKU: {item.sku}</span>
                            </div>
                            <div style={{ textAlign: 'right', marginLeft: 16, flexShrink: 0 }}>
                              <span style={{ color: '#1e3a5f', fontWeight: 600 }}>{fmt(Number(item.don_gia))}</span>
                              <span style={{ color: '#64748b', fontSize: 12 }}> x{item.so_luong}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Right: Shipping Address & Total */}
                      <div style={{ background: '#f8fbff', borderRadius: 12, padding: 14, fontSize: 13, border: '1px solid #e0effe' }}>
                        <h4 style={{ margin: '0 0 8px', fontSize: 13, color: '#1e3a8a', fontWeight: 800 }}>Địa chỉ nhận hàng:</h4>
                        <p style={{ margin: '0 0 4px', color: '#1e3a5f', fontWeight: 700 }}>{order.thong_tin_thanh_toan?.thong_tin_giao_hang?.ho_ten} - {order.thong_tin_thanh_toan?.thong_tin_giao_hang?.dien_thoai}</p>
                        <p style={{ margin: 0, color: '#475569', lineHeight: 1.4 }}>{order.thong_tin_thanh_toan?.thong_tin_giao_hang?.dia_chi}</p>
                        {order.thong_tin_thanh_toan?.thong_tin_giao_hang?.ghi_chu && (
                          <p style={{ margin: '6px 0 0', color: '#64748b', fontStyle: 'italic' }}>Ghi chú: "{order.thong_tin_thanh_toan?.thong_tin_giao_hang?.ghi_chu}"</p>
                        )}
                        <div style={{ borderTop: '1px solid #dbeafe', marginTop: 12, paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 800, color: '#1e3a8a' }}>Tổng thanh toán:</span>
                          <span style={{ fontSize: 16, fontWeight: 900, color: '#1d4ed8' }}>{fmt(orderTotal)}</span>
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
