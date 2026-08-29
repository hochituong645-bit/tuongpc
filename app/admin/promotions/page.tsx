"use client";

import { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Trash2, Eye, EyeOff, X, Loader2 } from 'lucide-react';
import { adminFetch } from '../apiHelper';

export default function Promotions() {
  const [promotions, setPromotions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  const [products, setProducts] = useState<any[]>([]);
  const [modal, setModal] = useState<{ open: boolean; type: string; item?: any }>({ open: false, type: 'create' });
  const [deleteModal, setDeleteModal] = useState({ open: false, id: '' });
  const [formData, setFormData] = useState({
    id: '',
    san_pham_id: '',
    ma_code: '',
    ten_chuong_trinh: '',
    kieu_giam_gia: 'phan_tram',
    gia_tri: '',
    don_toi_thieu: '0',
    gioi_han_voucher: 500,
    ngay_bat_dau: '',
    ngay_ket_thuc: '',
    trang_thai: true,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchPromotions = async () => {
    try {
      const data = await adminFetch('/admin/promotions');
      setPromotions(data.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products?limit=100');
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Không tải được danh sách sản phẩm');
      setProducts(json.data || []);
    } catch (err: any) {
      console.error('Failed to fetch products for promotions', err);
      showToast(err.message || 'Không thể tải danh sách sản phẩm');
    }
  };

  useEffect(() => { fetchPromotions(); fetchProducts(); }, []);

  const filteredPromotions = useMemo(() => {
    return promotions.filter(p =>
      (p.ma_code || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.ten_chuong_trinh || '').toLowerCase().includes(search.toLowerCase())
    );
  }, [promotions, search]);

  const handleToggleVisibility = async (promo: any) => {
    try {
      const newStatus = promo.trang_thai === 1 ? 0 : 1;
      await adminFetch(`/admin/promotions/${promo.id}`, {
        method: 'PUT',
        body: JSON.stringify({ trang_thai: newStatus }),
      });
      setPromotions(promotions.map(p => p.id === promo.id ? { ...p, trang_thai: newStatus } : p));
      showToast(newStatus === 1 ? 'Đã hiện khuyến mãi' : 'Đã ẩn khuyến mãi');
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await adminFetch(`/admin/promotions/${deleteModal.id}`, { method: 'DELETE' });
      setPromotions(promotions.filter(p => p.id !== deleteModal.id));
      setDeleteModal({ open: false, id: '' });
      showToast('Đã xóa khuyến mãi!');
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.ma_code.trim()) {
      showToast('Vui lòng nhập mã voucher');
      return;
    }

    if (Number(formData.gioi_han_voucher) > 500 || Number(formData.gioi_han_voucher) <= 0) {
      showToast('Giới hạn voucher phải từ 1 đến 500');
      return;
    }

    try {
      const payload = {
        san_pham_id: formData.san_pham_id || null,
        ma_code: formData.ma_code.trim().toUpperCase(),
        ten_chuong_trinh: formData.ten_chuong_trinh,
        phan_tram_giam: formData.kieu_giam_gia === 'phan_tram' ? parseFloat(formData.gia_tri) : null,
        so_tien_giam: formData.kieu_giam_gia === 'so_tien_co_dinh' ? parseFloat(formData.gia_tri) : null,
        don_toi_thieu: formData.don_toi_thieu ? parseFloat(formData.don_toi_thieu) : 0,
        gioi_han_voucher: Number(formData.gioi_han_voucher),
        ngay_bat_dau: formData.ngay_bat_dau,
        ngay_ket_thuc: formData.ngay_ket_thuc,
        trang_thai: formData.trang_thai ? 1 : 0
      };

      if (modal.type === 'create') {
        const data = await adminFetch('/admin/promotions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setPromotions([data.data, ...promotions]);
        showToast('Đã tạo khuyến mãi mới!');
      } else if (modal.type === 'edit' && formData.id) {
        const data = await adminFetch(`/admin/promotions/${formData.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setPromotions(promotions.map(p => p.id === formData.id ? data.data : p));
        showToast('Đã cập nhật khuyến mãi!');
      }
      setModal({ open: false, type: '' });
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    }
  };

  const openCreateModal = () => {
    setFormData({
      id: '',
      san_pham_id: '',
      ma_code: '',
      ten_chuong_trinh: '',
      kieu_giam_gia: 'phan_tram',
      gia_tri: '',
      don_toi_thieu: '0',
      gioi_han_voucher: 500,
      ngay_bat_dau: '',
      ngay_ket_thuc: '',
      trang_thai: true
    });
    setModal({ open: true, type: 'create' });
  };

  const openEditModal = (p: any) => {
    const isPercent = p.phan_tram_giam !== null && p.phan_tram_giam !== undefined;
    setFormData({
      id: p.id,
      san_pham_id: p.san_pham_id || '',
      ma_code: p.ma_code || '',
      ten_chuong_trinh: p.ten_chuong_trinh || '',
      kieu_giam_gia: isPercent ? 'phan_tram' : 'so_tien_co_dinh',
      gia_tri: String(isPercent ? p.phan_tram_giam : (p.so_tien_giam || '')),
      don_toi_thieu: String(p.don_toi_thieu || '0'),
      gioi_han_voucher: p.gioi_han_voucher ?? 500,
      ngay_bat_dau: p.ngay_bat_dau ? new Date(p.ngay_bat_dau).toISOString().slice(0, 16) : '',
      ngay_ket_thuc: p.ngay_ket_thuc ? new Date(p.ngay_ket_thuc).toISOString().slice(0, 16) : '',
      trang_thai: p.trang_thai === 1,
    });
    setModal({ open: true, type: 'edit', item: p });
  };

  const formatDate = (s: string) => s ? new Date(s).toLocaleDateString('vi-VN') : '---';

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
      <span style={{ marginLeft: 12 }}>Đang tải...</span>
    </div>
  );

  if (error) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--admin-danger)' }}>⚠️ {error}</div>;

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 24 }}>Quản lý khuyến mãi</h2>

      {toast && (
        <div style={{ position: 'fixed', bottom: 32, right: 32, background: 'var(--admin-sidebar-bg)', color: 'white', padding: '12px 24px', borderRadius: 8, zIndex: 1100 }}>
          {toast}
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, marginBottom: 24 }}>
        <div className="admin-card">
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Tổng khuyến mãi</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{promotions.length}</div>
        </div>
        <div className="admin-card">
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Đang hoạt động</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-success)' }}>{promotions.filter(p => p.trang_thai === 1).length}</div>
        </div>
        <div className="admin-card">
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Đã vô hiệu</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-danger)' }}>{promotions.filter(p => p.trang_thai === 0).length}</div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 24 }}>
        <div style={{ position: 'relative', maxWidth: 400, flex: 1 }}>
          <Search size={18} style={{ position: 'absolute', top: 12, left: 12, color: 'var(--admin-text-muted)' }} />
          <input type="text" className="admin-form-input" style={{ paddingLeft: 40, margin: 0 }}
            placeholder="Tìm theo mã code hoặc mô tả..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="admin-btn admin-btn-primary" onClick={openCreateModal}>
          <Plus size={18} /> Tạo khuyến mãi
        </button>
      </div>

      {/* Table */}
      <div className="admin-table-container">
        <table>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>Mã Code</th>
              <th>Chương trình</th>
              <th>Mức giảm</th>
              <th>Đơn tối thiểu</th>
              <th>Thời hạn</th>
              <th>Giới hạn</th>
              <th>Hiển thị</th>
              <th style={{ textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredPromotions.map(p => (
              <tr key={p.id}>
                <td style={{ fontWeight: 600 }}>
                  {p.san_pham?.ten ? (
                    p.san_pham.ten
                  ) : (
                    <span style={{ color: '#2563eb', background: '#eff6ff', padding: '3px 8px', borderRadius: 6, fontSize: 12, border: '1px solid #bfdbfe' }}>
                      🌟 Tất cả sản phẩm
                    </span>
                  )}
                </td>
                <td style={{ fontWeight: 600, color: 'var(--admin-primary)' }}>{p.ma_code}</td>
                <td style={{ maxWidth: 200 }}>{p.ten_chuong_trinh || '---'}</td>
                <td style={{ fontWeight: 700, color: 'var(--admin-danger)' }}>
                  {p.phan_tram_giam ? `${p.phan_tram_giam}%` : `${Number(p.so_tien_giam ?? 0).toLocaleString('vi-VN')} ₫`}
                </td>
                <td style={{ fontSize: 13, color: '#475569' }}>
                  {p.don_toi_thieu && Number(p.don_toi_thieu) > 0 ? `${Number(p.don_toi_thieu).toLocaleString('vi-VN')} ₫` : '0 ₫'}
                </td>
                <td style={{ fontSize: 13 }}>{formatDate(p.ngay_bat_dau)} - {formatDate(p.ngay_ket_thuc)}</td>
                <td>{p.gioi_han_voucher ?? 500}</td>
                <td>
                  <span className={`admin-badge ${p.trang_thai === 1 ? 'active' : 'cancelled'}`}>
                    {p.trang_thai === 1 ? 'Hiện' : 'Ẩn'}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button className="admin-btn admin-btn-outline" style={{ padding: '6px' }} title="Chỉnh sửa" onClick={() => openEditModal(p)}>
                      Sửa
                    </button>
                    <button className="admin-btn admin-btn-outline" style={{ padding: '6px' }} title={p.trang_thai === 1 ? "Ẩn" : "Hiện"} onClick={() => handleToggleVisibility(p)}>
                      {p.trang_thai === 1 ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                    <button className="admin-btn admin-btn-outline" style={{ padding: '6px', color: 'var(--admin-danger)' }} title="Xóa" onClick={() => setDeleteModal({ open: true, id: p.id })}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredPromotions.length === 0 && (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--admin-text-muted)' }}>Chưa có khuyến mãi</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modal.open && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-content large">
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">{modal.type === 'edit' ? 'Chỉnh sửa khuyến mãi' : 'Tạo khuyến mãi mới'}</h3>
              <button className="admin-modal-close" onClick={() => setModal({ open: false, type: '' })}><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Sản phẩm áp dụng (Tùy chọn)</label>
                  <select className="admin-form-input" value={formData.san_pham_id} onChange={(e) => setFormData({ ...formData, san_pham_id: e.target.value })}>
                    <option value="">-- Tất cả sản phẩm (Toàn bộ đơn hàng) --</option>
                    {products.map(product => (
                      <option key={product.id} value={product.id}>{product.ten}</option>
                    ))}
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Mã voucher *</label>
                  <input type="text" className="admin-form-input" required value={formData.ma_code} onChange={(e) => setFormData({ ...formData, ma_code: e.target.value.toUpperCase() })} placeholder="VD: SAVE20" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Chương trình / Tên khuyến mãi *</label>
                  <input type="text" className="admin-form-input" required value={formData.ten_chuong_trinh} onChange={(e) => setFormData({ ...formData, ten_chuong_trinh: e.target.value })} placeholder="VD: Giảm giá nhân dịp khai trương" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Đơn tối thiểu áp dụng (VNĐ)</label>
                  <input type="number" className="admin-form-input" min="0" value={formData.don_toi_thieu} onChange={(e) => setFormData({ ...formData, don_toi_thieu: e.target.value })} placeholder="0" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Hình thức giảm</label>
                  <select className="admin-form-input" value={formData.kieu_giam_gia} onChange={(e) => setFormData({ ...formData, kieu_giam_gia: e.target.value })}>
                    <option value="phan_tram">Giảm theo phần trăm (%)</option>
                    <option value="so_tien_co_dinh">Giảm số tiền cố định (VNĐ)</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Giá trị giảm *</label>
                  <input type="number" className="admin-form-input" required min="1" value={formData.gia_tri} onChange={(e) => setFormData({ ...formData, gia_tri: e.target.value })} placeholder={formData.kieu_giam_gia === 'phan_tram' ? 'VD: 15' : 'VD: 50000'} />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Giới hạn số lượng voucher (1 - 500) *</label>
                  <input type="number" className="admin-form-input" required min="1" max="500" value={formData.gioi_han_voucher} onChange={(e) => setFormData({ ...formData, gioi_han_voucher: Number(e.target.value) })} />
                </div>
                <div className="admin-form-group" style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 28 }}>
                  <input type="checkbox" id="trang_thai" checked={formData.trang_thai} onChange={(e) => setFormData({ ...formData, trang_thai: e.target.checked })} style={{ width: 20, height: 20 }} />
                  <label htmlFor="trang_thai" style={{ fontWeight: 500 }}>Kích hoạt hiển thị công khai</label>
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Thời gian bắt đầu *</label>
                  <input type="datetime-local" className="admin-form-input" required value={formData.ngay_bat_dau} onChange={(e) => setFormData({ ...formData, ngay_bat_dau: e.target.value })} />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Thời gian kết thúc *</label>
                  <input type="datetime-local" className="admin-form-input" required value={formData.ngay_ket_thuc} onChange={(e) => setFormData({ ...formData, ngay_ket_thuc: e.target.value })} />
                </div>
              </div>
              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setModal({ open: false, type: '' })}>Hủy</button>
                <button type="submit" className="admin-btn admin-btn-primary">{modal.type === 'edit' ? 'Lưu thay đổi' : 'Tạo khuyến mãi'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteModal.open && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-content">
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Xác nhận xóa</h3>
              <button className="admin-modal-close" onClick={() => setDeleteModal({ open: false, id: '' })}><X size={20} /></button>
            </div>
            <p>Bạn có chắc chắn muốn xóa khuyến mãi này không?</p>
            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn-outline" onClick={() => setDeleteModal({ open: false, id: '' })}>Hủy</button>
              <button className="admin-btn admin-btn-danger" onClick={handleDelete}>Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
