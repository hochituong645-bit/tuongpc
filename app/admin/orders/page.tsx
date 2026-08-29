"use client";

import { useState, useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { adminFetch } from '../apiHelper';
import * as XLSX from 'xlsx';

export default function Orders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);
  const [detailModal, setDetailModal] = useState<{ open: boolean; order: any }>({ open: false, order: null });

  const showToast = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchOrders = async () => {
    try {
      const data = await adminFetch('/admin/orders');
      setOrders(data.data || []);
    } catch (err: any) {
      setError(err.message || 'Lỗi tải đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const id = o.ma_don_hang || o.id || '';
      const delivery = o.thong_tin_thanh_toan?.thong_tin_giao_hang;
      const name = delivery?.ho_ten || o.nguoi_dung?.ho_ten || o.nguoi_dung?.email || '';
      const phone = delivery?.dien_thoai || o.nguoi_dung?.dien_thoai || '';
      const address = delivery?.dia_chi || o.nguoi_dung?.dia_chi || '';
      const matchSearch =
        id.toLowerCase().includes(search.toLowerCase()) ||
        name.toLowerCase().includes(search.toLowerCase()) ||
        phone.toLowerCase().includes(search.toLowerCase()) ||
        address.toLowerCase().includes(search.toLowerCase());

      const matchStatus = statusFilter === 'All' || o.trang_thai === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(() => {
    return {
      totalOrders: orders.length,
      pending: orders.filter(o => o.trang_thai === 'cho_xu_ly').length,
      confirmed: orders.filter(o => o.trang_thai === 'dang_xu_ly').length,
      shipping: orders.filter(o => o.trang_thai === 'dang_giao').length,
      delivered: orders.filter(o => o.trang_thai === 'hoan_thanh').length,
      canceled: orders.filter(o => o.trang_thai === 'da_huy').length,
    };
  }, [orders]);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      await adminFetch(`/admin/orders/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ trang_thai: newStatus })
      });
      showToast('Cập nhật trạng thái thành công');
      fetchOrders();
      if (detailModal.open && detailModal.order?.id === id) {
        setDetailModal({
          open: true,
          order: { ...detailModal.order, trang_thai: newStatus, cap_nhat_luc: new Date().toISOString() }
        });
      }
    } catch (err: any) {
      showToast(err.message || 'Lỗi cập nhật', true);
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'cho_xu_ly': return 'Chờ xác nhận';
      case 'dang_xu_ly': return 'Đã xác nhận';
      case 'dang_giao': return 'Đang giao';
      case 'hoan_thanh': return 'Đã giao';
      case 'da_huy': return 'Đã hủy';
      default: return status;
    }
  };

  const getBadgeClass = (status: string) => {
    switch (status) {
      case 'cho_xu_ly': return 'admin-badge-warning';
      case 'dang_xu_ly': return 'admin-badge-primary';
      case 'dang_giao': return 'admin-badge-info';
      case 'hoan_thanh': return 'admin-badge-success';
      case 'da_huy': return 'admin-badge-danger';
      default: return '';
    }
  };

  const formatCurrency = (val: number | string) => {
    return Number(val || 0).toLocaleString('vi-VN') + ' đ';
  };

  const handleExportExcel = () => {
    if (orders.length === 0) {
      showToast('Không có dữ liệu đơn hàng để xuất Excel', true);
      return;
    }

    const dataToExport = orders.map((o) => {
      const totalAmount = o.items ? o.items.reduce((sum: number, item: any) => sum + Number(item.thanh_tien), 0) : 0;
      const itemsString = o.items ? o.items.map((i: any) => `${i.ten} (x${i.so_luong})`).join(', ') : '';
      const delivery = o.thong_tin_thanh_toan?.thong_tin_giao_hang;

      return {
        'Mã đơn hàng': o.ma_don_hang,
        'Khách hàng': delivery?.ho_ten || o.nguoi_dung?.ho_ten || '---',
        'Email': delivery?.email || o.nguoi_dung?.email || '---',
        'Số điện thoại': delivery?.dien_thoai || o.nguoi_dung?.dien_thoai || '---',
        'Địa chỉ giao hàng': delivery?.dia_chi || o.nguoi_dung?.dia_chi || '---',
        'Sản phẩm': itemsString,
        'Tổng tiền (VNĐ)': totalAmount,
        'Phương thức thanh toán': o.thong_tin_thanh_toan?.phuong_thuc || 'cod',
        'Trạng thái': getStatusLabel(o.trang_thai),
        'Ngày đặt': new Date(o.tao_luc).toLocaleString('vi-VN')
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Đơn Hàng');
    XLSX.writeFile(workbook, `Danh_Sach_Don_Hang_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast('Đã xuất file Excel thành công!');
  };

  if (loading && orders.length === 0) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
      <span style={{ marginLeft: 12 }}>Đang tải danh sách đơn hàng...</span>
    </div>
  );

  if (error) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--admin-danger)' }}>{error}</div>;

  return (
    <div>
      {toast && (
        <div style={{ position: 'fixed', bottom: 32, right: 32, background: toast.isError ? 'var(--admin-danger)' : 'var(--admin-success)', color: 'white', padding: '12px 24px', borderRadius: 8, boxShadow: 'var(--admin-shadow-lg)', zIndex: 1100 }}>
          {toast.msg}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: 'var(--admin-text-main)' }}>Đơn hàng</h2>
        <button className="admin-btn admin-btn-primary" onClick={handleExportExcel} style={{ borderRadius: '8px', fontWeight: 'bold' }}>
          Xuất file Excel
        </button>
      </div>

      {/* Stats Cards Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 24 }}>
        <div className="admin-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>Tổng số đơn hàng</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{stats.totalOrders}</div>
        </div>
        <div className="admin-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>Chờ xác nhận</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--admin-warning)', marginTop: 4 }}>{stats.pending}</div>
        </div>
        <div className="admin-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>Đã xác nhận</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--admin-primary)', marginTop: 4 }}>{stats.confirmed}</div>
        </div>
        <div className="admin-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>Đang vận chuyển</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#ca8a04', marginTop: 4 }}>{stats.shipping}</div>
        </div>
        <div className="admin-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>Đã giao</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--admin-success)', marginTop: 4 }}>{stats.delivered}</div>
        </div>
        <div className="admin-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>Đã hủy</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--admin-danger)', marginTop: 4 }}>{stats.canceled}</div>
        </div>
      </div>

      {/* Filters and search */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 280 }}>
          <input
            type="text"
            className="admin-form-input"
            style={{ margin: 0 }}
            placeholder="Tìm theo mã đơn hàng, tên khách, số điện thoại hoặc địa chỉ..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          className="admin-form-input"
          style={{ width: 220, margin: 0, cursor: 'pointer' }}
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="All">Tất cả trạng thái</option>
          <option value="cho_xu_ly">Chờ xác nhận</option>
          <option value="dang_xu_ly">Đã xác nhận</option>
          <option value="dang_giao">Đang giao</option>
          <option value="hoan_thanh">Đã giao</option>
          <option value="da_huy">Đã hủy</option>
        </select>
      </div>

      {/* Table Container */}
      <div className="admin-table-container" style={{ overflowX: 'auto', background: '#fff', borderRadius: 12, border: '1px solid var(--admin-border-color)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1.5px solid #e2e8f0' }}>
              <th style={{ padding: '14px 12px', textAlign: 'left', minWidth: 120, fontWeight: 700 }}>Mã Đơn Hàng</th>
              <th style={{ padding: '14px 12px', textAlign: 'left', minWidth: 220, fontWeight: 700 }}>Khách Hàng & Địa Chỉ</th>
              <th style={{ padding: '14px 12px', textAlign: 'left', minWidth: 200, fontWeight: 700 }}>Sản Phẩm</th>
              <th style={{ padding: '14px 12px', textAlign: 'center', width: 80, fontWeight: 700 }}>Số Lượng</th>
              <th style={{ padding: '14px 12px', textAlign: 'right', width: 130, fontWeight: 700 }}>Tổng Tiền</th>
              <th style={{ padding: '14px 12px', textAlign: 'center', width: 110, fontWeight: 700 }}>Ngày Đặt</th>
              <th style={{ padding: '14px 12px', textAlign: 'center', width: 120, fontWeight: 700 }}>Trạng Thái</th>
              <th style={{ padding: '14px 12px', textAlign: 'center', width: 90, fontWeight: 700 }}>Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--admin-text-muted)' }}>
                  Không tìm thấy đơn hàng nào.
                </td>
              </tr>
            ) : filteredOrders.map(o => {
              const totalQty = o.items ? o.items.reduce((sum: number, item: any) => sum + item.so_luong, 0) : 0;
              const totalAmount = o.items ? o.items.reduce((sum: number, item: any) => sum + Number(item.thanh_tien), 0) : 0;
              const delivery = o.thong_tin_thanh_toan?.thong_tin_giao_hang;
              const customerName = delivery?.ho_ten || o.nguoi_dung?.ho_ten || '---';
              const customerPhone = delivery?.dien_thoai || o.nguoi_dung?.dien_thoai || '---';
              const customerAddress = delivery?.dia_chi || o.nguoi_dung?.dia_chi || '';

              return (
                <tr key={o.id} style={{ borderBottom: '1px solid #f1f5f9', verticalAlign: 'top' }}>
                  <td style={{ padding: '14px 12px' }}>
                    <button
                      onClick={() => setDetailModal({ open: true, order: o })}
                      style={{ background: 'none', border: 'none', padding: 0, fontWeight: 800, color: '#1d4ed8', cursor: 'pointer', fontSize: '13px', textAlign: 'left', wordBreak: 'break-all' }}
                      title="Nhấp để xem chi tiết"
                    >
                      {o.ma_don_hang}
                    </button>
                    {Boolean(o.an_nguoi_dung) && (
                      <div style={{ marginTop: 4 }}>
                        <span style={{ fontSize: '10px', background: '#f1f5f9', color: '#64748b', padding: '2px 6px', borderRadius: 4, border: '1px solid #cbd5e1' }}>
                          Khách đã ẩn
                        </span>
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '14px 12px', lineHeight: 1.45 }}>
                    <div style={{ fontWeight: 700, color: 'var(--admin-text-main)', fontSize: '13px' }}>{customerName}</div>
                    <div style={{ fontSize: '12px', color: 'var(--admin-text-muted)', marginTop: 2 }}>{customerPhone}</div>
                    {customerAddress && (
                      <div style={{ fontSize: '12px', color: '#0369a1', marginTop: 4, lineHeight: 1.4, wordBreak: 'break-word' }}>
                        {customerAddress}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '14px 12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {o.items && o.items.map((item: any) => (
                        <div key={item.id} style={{ fontSize: '13px', color: 'var(--admin-text-main)', lineHeight: 1.4, wordBreak: 'break-word' }}>
                          • {item.ten}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td style={{ padding: '14px 12px', textAlign: 'center', fontWeight: 700, color: 'var(--admin-text-muted)' }}>
                    {totalQty}
                  </td>
                  <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 800, color: '#1d4ed8', fontSize: '14px', whiteSpace: 'nowrap' }}>
                    {formatCurrency(totalAmount)}
                  </td>
                  <td style={{ padding: '14px 12px', textAlign: 'center', fontSize: '12px', color: 'var(--admin-text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(o.tao_luc).toLocaleDateString('vi-VN')}
                  </td>
                  <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                    <span className={`admin-badge ${getBadgeClass(o.trang_thai)}`} style={{ minWidth: 90, textAlign: 'center', display: 'inline-block', fontSize: '12px', padding: '4px 8px' }}>
                      {getStatusLabel(o.trang_thai)}
                    </span>
                  </td>
                  <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                    <button
                      className="admin-btn admin-btn-primary"
                      style={{
                        padding: '6px 14px',
                        fontSize: '12px',
                        fontWeight: 700,
                        borderRadius: 8,
                        background: '#1d4ed8',
                        color: '#fff',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(29,78,216,0.25)',
                        whiteSpace: 'nowrap'
                      }}
                      onClick={() => setDetailModal({ open: true, order: o })}
                    >
                      Xem
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {detailModal.open && detailModal.order && (() => {
        const modalDelivery = detailModal.order.thong_tin_thanh_toan?.thong_tin_giao_hang;
        const modalName = modalDelivery?.ho_ten || detailModal.order.nguoi_dung?.ho_ten || '---';
        const modalPhone = modalDelivery?.dien_thoai || detailModal.order.nguoi_dung?.dien_thoai || '---';
        const modalAddress = modalDelivery?.dia_chi || detailModal.order.nguoi_dung?.dia_chi || '---';
        const modalEmail = modalDelivery?.email || detailModal.order.nguoi_dung?.email || '---';
        const modalMethod = detailModal.order.thong_tin_thanh_toan?.phuong_thuc;

        return (
          <div className="admin-modal-overlay">
            <div className="admin-modal-content large" style={{ width: '90%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto' }}>
              <div className="admin-modal-header">
                <h3 className="admin-modal-title">Chi tiết đơn hàng: {detailModal.order.ma_don_hang}</h3>
                <button className="admin-modal-close" onClick={() => setDetailModal({ open: false, order: null })}>×</button>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
                <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--admin-border-color)' }}>
                  <h4 style={{ margin: '0 0 12px 0', color: 'var(--admin-primary)' }}>Thông tin nhận hàng</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '13px' }}>
                    <div>Người nhận: <strong>{modalName}</strong></div>
                    <div>Điện thoại: <strong>{modalPhone}</strong></div>
                    <div>Địa chỉ giao: <strong style={{ color: '#1d4ed8' }}>{modalAddress}</strong></div>
                    {modalDelivery?.ghi_chu && <div>Ghi chú: <em style={{ color: '#b45309' }}>"{modalDelivery.ghi_chu}"</em></div>}
                    <div>Email: <span>{modalEmail}</span></div>
                  </div>
                </div>
                <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--admin-border-color)' }}>
                  <h4 style={{ margin: '0 0 12px 0', color: 'var(--admin-primary)' }}>Thông tin đơn hàng</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '13px' }}>
                    <div>Ngày đặt: <strong>{new Date(detailModal.order.tao_luc).toLocaleString('vi-VN')}</strong></div>
                    <div>Thanh toán: <strong style={{ color: '#059669' }}>{modalMethod === 'cod' ? 'Khi nhận hàng (COD)' : modalMethod === 'momo' ? 'Ví MoMo' : 'Chuyển khoản (QR)'}</strong></div>
                    <div>Mã tài khoản: <code>{detailModal.order.nguoi_dung_id ? detailModal.order.nguoi_dung_id.substring(0, 8) : '---'}...</code></div>
                    <div>Trạng thái hiện tại: <span className={`admin-badge ${getBadgeClass(detailModal.order.trang_thai)}`}>{getStatusLabel(detailModal.order.trang_thai)}</span></div>
                    {Boolean(detailModal.order.an_nguoi_dung) && (
                      <div>Hiển thị: <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '12px' }}>Khách hàng đã ẩn khỏi lịch sử của họ</span></div>
                    )}
                  </div>
                </div>
              </div>

            <h4 style={{ margin: '0 0 12px 0' }}>Sản phẩm trong đơn</h4>
            <div className="admin-table-container" style={{ margin: '0 0 24px 0', border: '1px solid var(--admin-border-color)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    <th style={{ padding: '10px 12px', fontSize: '12px' }}>Tên sản phẩm</th>
                    <th style={{ padding: '10px 12px', fontSize: '12px', width: '80px', textAlign: 'center' }}>Số lượng</th>
                    <th style={{ padding: '10px 12px', fontSize: '12px', width: '120px', textAlign: 'right' }}>Giá bán</th>
                    <th style={{ padding: '10px 12px', fontSize: '12px', width: '130px', textAlign: 'right' }}>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {detailModal.order.items?.map((item: any) => (
                    <tr key={item.id}>
                      <td style={{ padding: '10px 12px', fontSize: '13px', fontWeight: 600 }}>{item.ten}</td>
                      <td style={{ padding: '10px 12px', fontSize: '13px', textAlign: 'center' }}>{item.so_luong}</td>
                      <td style={{ padding: '10px 12px', fontSize: '13px', textAlign: 'right' }}>{formatCurrency(item.don_gia)}</td>
                      <td style={{ padding: '10px 12px', fontSize: '13px', textAlign: 'right', fontWeight: 600, color: 'var(--admin-primary)' }}>{formatCurrency(item.thanh_tien)}</td>
                    </tr>
                  ))}
                  <tr style={{ background: '#eff6ff' }}>
                    <td colSpan={3} style={{ padding: '12px', fontWeight: 700, textAlign: 'right', fontSize: '14px' }}>Tổng thanh toán:</td>
                    <td style={{ padding: '12px', fontWeight: 800, textAlign: 'right', color: 'var(--admin-primary)', fontSize: '15px' }}>
                      {formatCurrency(detailModal.order.items?.reduce((sum: number, item: any) => sum + Number(item.thanh_tien), 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h4 style={{ margin: '0 0 12px 0' }}>Cập nhật trạng thái đơn hàng</h4>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {detailModal.order.trang_thai === 'cho_xu_ly' && (
                <button className="admin-btn admin-btn-primary" onClick={() => updateStatus(detailModal.order.id, 'dang_xu_ly')}>
                  Xác nhận đơn
                </button>
              )}
              {detailModal.order.trang_thai === 'dang_xu_ly' && (
                <button className="admin-btn admin-btn-primary" style={{ background: '#ca8a04' }} onClick={() => updateStatus(detailModal.order.id, 'dang_giao')}>
                  Vận chuyển hàng
                </button>
              )}
              {detailModal.order.trang_thai === 'dang_giao' && (
                <button className="admin-btn admin-btn-primary" style={{ background: 'var(--admin-success)' }} onClick={() => updateStatus(detailModal.order.id, 'hoan_thanh')}>
                  Hoàn thành giao
                </button>
              )}
              {['cho_xu_ly', 'dang_xu_ly', 'dang_giao'].includes(detailModal.order.trang_thai) && (
                <button className="admin-btn admin-btn-outline" style={{ color: 'var(--admin-danger)', borderColor: 'rgba(239,68,68,0.3)' }} onClick={() => updateStatus(detailModal.order.id, 'da_huy')}>
                  Hủy đơn hàng
                </button>
              )}
              {['hoan_thanh', 'da_huy'].includes(detailModal.order.trang_thai) && (
                <div style={{ color: 'var(--admin-text-muted)', fontSize: '13px', fontStyle: 'italic' }}>
                  Đơn hàng này đã hoàn thành hoặc đã bị hủy, không thể thay đổi trạng thái nữa.
                </div>
              )}
            </div>

            <div className="admin-modal-footer" style={{ borderTop: '1px solid var(--admin-border-color)', paddingTop: 16 }}>
              <button className="admin-btn admin-btn-outline" onClick={() => setDetailModal({ open: false, order: null })}>Đóng</button>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
}
