"use client";

import { useState, useEffect } from 'react';
import { Plus, Trash2, Eye, EyeOff, X, Loader2, Image as ImageIcon, Link as LinkIcon, AlertCircle, Pencil } from 'lucide-react';
import { adminFetch } from '../apiHelper';

export default function AdminAds() {
  const [ads, setAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    tieu_de: '',
    hinh_anh_url: '',
    lien_ket: '',
    vi_tri: 'home_banner',
    thu_tu: 0,
    trang_thai: 1
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchAds = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminFetch('/admin/ads');
      setAds(data.data || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Lỗi khi tải danh sách quảng cáo');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAds();
  }, []);

  const handleToggleStatus = async (ad: any) => {
    try {
      const newStatus = ad.trang_thai === 1 ? 0 : 1;
      await adminFetch(`/admin/ads/${ad.id}`, {
        method: 'PUT',
        body: JSON.stringify({ trang_thai: newStatus })
      });
      setAds(ads.map(a => a.id === ad.id ? { ...a, trang_thai: newStatus } : a));
      showToast(newStatus === 1 ? 'Đã hiển thị banner' : 'Đã ẩn banner');
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa banner này?')) return;
    try {
      await adminFetch(`/admin/ads/${id}`, { method: 'DELETE' });
      setAds(ads.filter(a => a.id !== id));
      showToast('Đã xóa banner thành công!');
    } catch (err: any) {
      showToast('Xóa thất bại: ' + err.message);
    }
  };

  const handleLocalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setFormData(prev => ({
        ...prev,
        hinh_anh_url: base64String
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tieu_de.trim()) {
      showToast('Vui lòng nhập tiêu đề quảng cáo');
      return;
    }
    if (!formData.hinh_anh_url.trim()) {
      showToast('Vui lòng chọn hoặc nhập ảnh quảng cáo');
      return;
    }

    setSaving(true);
    try {
      if (modalType === 'edit' && editingId) {
        const data = await adminFetch(`/admin/ads/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        });
        if (data.success) {
          showToast('Cập nhật banner thành công!');
          setIsModalOpen(false);
          fetchAds();
        }
      } else {
        const data = await adminFetch('/admin/ads', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        if (data.success) {
          showToast('Tạo banner quảng cáo thành công!');
          setIsModalOpen(false);
          fetchAds();
        }
      }
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      tieu_de: '',
      hinh_anh_url: '',
      lien_ket: '',
      vi_tri: 'home_banner',
      thu_tu: 0,
      trang_thai: 1
    });
    setModalType('create');
    setIsModalOpen(true);
  };

  const openEditModal = (ad: any) => {
    setEditingId(ad.id);
    setFormData({
      tieu_de: ad.tieu_de || '',
      hinh_anh_url: ad.hinh_anh_url || '',
      lien_ket: ad.lien_ket || '',
      vi_tri: ad.vi_tri || 'home_banner',
      thu_tu: ad.thu_tu ?? 0,
      trang_thai: ad.trang_thai ?? 1
    });
    setModalType('edit');
    setIsModalOpen(true);
  };

  if (loading && ads.length === 0) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
      <span style={{ marginLeft: 12 }}>Đang tải danh sách quảng cáo...</span>
    </div>
  );

  return (
    <div>
      {toast && (
        <div style={{ position: 'fixed', bottom: 32, right: 32, background: 'var(--admin-success)', color: 'white', padding: '12px 24px', borderRadius: 8, boxShadow: 'var(--admin-shadow-lg)', zIndex: 1100 }}>
          {toast}
        </div>
      )}

      {/* Header section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: 'var(--admin-text-main)' }}>BANNERS & QUẢNG CÁO</h2>
        <button className="admin-btn admin-btn-primary" onClick={openAddModal} style={{ borderRadius: '8px', fontWeight: 'bold' }}>
          <Plus size={18} />
          Thêm banner mới
        </button>
      </div>

      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 16, backgroundColor: '#fef2f2', color: '#dc2626', borderRadius: 8, marginBottom: 24 }}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Grid List */}
      {ads.length === 0 ? (
        <div className="admin-card" style={{ textAlign: 'center', padding: '60px 0', color: 'var(--admin-text-muted)' }}>
          <ImageIcon size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
          <p style={{ fontSize: 16, fontWeight: 600 }}>Chưa có banner quảng cáo nào</p>
          <p style={{ fontSize: 14 }}>Hãy nhấp nút "Thêm banner mới" ở trên để tạo quảng cáo hiển thị trên trang chủ.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
          {ads.map((ad) => {
            const isBase64 = ad.hinh_anh_url?.startsWith('data:image/');
            return (
              <div key={ad.id} className="admin-card" style={{ display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', border: '1.5px solid var(--admin-border-color)' }}>
                {/* Banner Image Preview */}
                <div style={{ height: 160, width: '100%', background: '#f1f5f9', position: 'relative', overflow: 'hidden', borderBottom: '1px solid var(--admin-border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {ad.hinh_anh_url ? (
                    <img src={ad.hinh_anh_url} alt={ad.tieu_de} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <ImageIcon size={32} style={{ color: 'var(--admin-text-muted)' }} />
                  )}
                  <span style={{ position: 'absolute', top: 12, right: 12, background: ad.trang_thai === 1 ? 'var(--admin-success)' : 'var(--admin-text-muted)', color: 'white', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20 }}>
                    {ad.trang_thai === 1 ? 'Hiển thị' : 'Ẩn'}
                  </span>
                </div>

                {/* Banner Info */}
                <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--admin-text-main)', lineHeight: 1.4 }}>
                    {ad.tieu_de}
                  </h3>
                  
                  <div style={{ fontSize: 13, color: 'var(--admin-text-muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <LinkIcon size={14} />
                      <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {ad.lien_ket || 'Không có liên kết'}
                      </span>
                    </div>
                    <div>Thứ tự hiển thị: <strong>{ad.thu_tu}</strong></div>
                    <div>Vị trí: <code>{ad.vi_tri}</code></div>
                  </div>

                  {/* Actions */}
                  <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--admin-border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <button className="admin-btn admin-btn-outline" style={{ padding: '6px 10px', fontSize: 12, gap: 4 }} onClick={() => handleToggleStatus(ad)}>
                      {ad.trang_thai === 1 ? <EyeOff size={14} /> : <Eye size={14} />}
                      {ad.trang_thai === 1 ? 'Ẩn' : 'Hiện'}
                    </button>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button 
                        className="admin-btn admin-btn-outline" 
                        style={{ padding: '6px 10px', fontSize: 12, gap: 4, color: 'var(--admin-primary)', borderColor: 'var(--admin-primary)' }} 
                        onClick={() => openEditModal(ad)}
                      >
                        <Pencil size={14} />
                        Sửa
                      </button>

                      <button 
                        className="admin-btn admin-btn-outline" 
                        style={{ padding: '6px 10px', fontSize: 12, gap: 4, color: 'var(--admin-danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }} 
                        onClick={() => handleDelete(ad.id)}
                      >
                        <Trash2 size={14} />
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-content" style={{ width: '90%', maxWidth: '500px' }}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">
                {modalType === 'edit' ? 'Chỉnh sửa Banner Quảng Cáo' : 'Thêm Banner Quảng Cáo Mới'}
              </h3>
              <button className="admin-modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit}>
              <div className="admin-modal-body" style={{ padding: '20px 0' }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Tiêu đề / Tên banner <span style={{ color: 'var(--admin-danger)' }}>*</span></label>
                  <input type="text" className="admin-form-input" required placeholder="Ví dụ: Giảm giá mùa hè 50%"
                    value={formData.tieu_de} onChange={e => setFormData({ ...formData, tieu_de: e.target.value })} />
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">Đường dẫn liên kết (Link chuyển hướng)</label>
                  <input type="text" className="admin-form-input" placeholder="Ví dụ: /products hoặc URL ngoài"
                    value={formData.lien_ket} onChange={e => setFormData({ ...formData, lien_ket: e.target.value })} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Thứ tự hiển thị</label>
                    <input type="number" className="admin-form-input" min={0}
                      value={formData.thu_tu} onChange={e => setFormData({ ...formData, thu_tu: Number(e.target.value) })} />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Trạng thái</label>
                    <select className="admin-form-input"
                      value={formData.trang_thai} onChange={e => setFormData({ ...formData, trang_thai: Number(e.target.value) })}>
                      <option value={1}>Hiển thị</option>
                      <option value={0}>Ẩn</option>
                    </select>
                  </div>
                </div>

                <div className="admin-form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label className="admin-form-label" style={{ margin: 0 }}>Hình ảnh quảng cáo <span style={{ color: 'var(--admin-danger)' }}>*</span></label>
                    <label className="admin-btn admin-btn-outline" style={{ padding: '4px 8px', fontSize: '11px', gap: 4, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      <ImageIcon size={12} /> Chọn từ máy
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLocalImageUpload} />
                    </label>
                  </div>

                  <input type="text" className="admin-form-input" placeholder="Hoặc dán URL hình ảnh..."
                    value={formData.hinh_anh_url.startsWith('data:image/') ? '[Ảnh tải lên từ thiết bị]' : formData.hinh_anh_url} 
                    onChange={e => setFormData({ ...formData, hinh_anh_url: e.target.value })}
                    readOnly={formData.hinh_anh_url.startsWith('data:image/')} />
                  
                  {formData.hinh_anh_url && (
                    <div style={{ marginTop: 12, height: 120, width: '100%', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--admin-border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
                      <img src={formData.hinh_anh_url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setIsModalOpen(false)}>
                  Hủy bỏ
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? <Loader2 className="spin" size={16} /> : (modalType === 'edit' ? 'Lưu thay đổi' : 'Tạo banner')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
