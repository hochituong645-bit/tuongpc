"use client";

import { useState, useEffect } from 'react';
import { Save, Store, Mail, Phone, MapPin, FileText, ShieldCheck, Loader2 } from 'lucide-react';
import { adminFetch } from '../apiHelper';

export default function StoreInfo() {
  const [formData, setFormData] = useState({
    ten_cua_hang: '',
    email: '',
    dien_thoai: '',
    dia_chi: '',
    mo_ta: '',
    chinh_sach: '',
  });

  const [errors, setErrors] = useState<any>({});
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load from backend API on mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await adminFetch('/admin/settings');
        if (data.data) {
          setFormData({
            ten_cua_hang: data.data.ten_cua_hang || '',
            email: data.data.email || '',
            dien_thoai: data.data.dien_thoai || data.data.so_dien_thoai || '',
            dia_chi: data.data.dia_chi || '',
            mo_ta: data.data.mo_ta || '',
            chinh_sach: data.data.chinh_sach || '',
          });
        }
      } catch {
        // Fallback to localStorage if API fails
        const saved = localStorage.getItem('storeInfo');
        if (saved) {
          const parsed = JSON.parse(saved);
          setFormData({
            ten_cua_hang: parsed.name || '',
            email: parsed.email || '',
            dien_thoai: parsed.phone || parsed.dien_thoai || parsed.so_dien_thoai || '',
            dia_chi: parsed.address || '',
            mo_ta: parsed.description || '',
            chinh_sach: parsed.policies || '',
          });
        }
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: any = {};

    if (!formData.ten_cua_hang.trim()) newErrors.ten_cua_hang = 'Tên cửa hàng không được để trống';
    if (formData.email && !validateEmail(formData.email)) newErrors.email = 'Email không đúng định dạng';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    setErrors({});

    try {
      await adminFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...formData,
          so_dien_thoai: formData.dien_thoai,
          dien_thoai: formData.dien_thoai,
        }),
      });
      // Also save to localStorage as backup
      localStorage.setItem('storeInfo', JSON.stringify({
        name: formData.ten_cua_hang, email: formData.email,
        phone: formData.dien_thoai, address: formData.dia_chi,
        description: formData.mo_ta, policies: formData.chinh_sach
      }));
      showToast('Đã lưu thay đổi thành công!');
    } catch (err: any) {
      showToast('Lỗi khi lưu: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
      <span style={{ marginLeft: 12 }}>Đang tải...</span>
    </div>
  );

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 24, margin: 0 }}>Cấu hình thông tin cửa hàng</h2>

      {toast && (
        <div style={{ position: 'fixed', bottom: 32, right: 32, background: 'var(--admin-success)', color: 'white', padding: '12px 24px', borderRadius: 8, boxShadow: 'var(--admin-shadow-lg)', zIndex: 1100 }}>
          {toast}
        </div>
      )}

      <div className="admin-card" style={{ maxWidth: 800, margin: '24px auto' }}>
        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            
            {/* Store Name */}
            <div className="admin-form-group" style={{ gridColumn: '1 / span 2' }}>
              <label className="admin-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Store size={16} /> Tên cửa hàng <span style={{ color: 'var(--admin-danger)' }}>*</span>
              </label>
              <input type="text" className="admin-form-input"
                value={formData.ten_cua_hang}
                onChange={(e) => setFormData({ ...formData, ten_cua_hang: e.target.value })}
                style={{ borderColor: errors.ten_cua_hang ? 'var(--admin-danger)' : '' }} />
              {errors.ten_cua_hang && <div style={{ color: 'var(--admin-danger)', fontSize: 12, marginTop: 4 }}>{errors.ten_cua_hang}</div>}
            </div>

            {/* Email */}
            <div className="admin-form-group">
              <label className="admin-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={16} /> Email liên hệ
              </label>
              <input type="email" className="admin-form-input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{ borderColor: errors.email ? 'var(--admin-danger)' : '' }} />
              {errors.email && <div style={{ color: 'var(--admin-danger)', fontSize: 12, marginTop: 4 }}>{errors.email}</div>}
            </div>

            {/* Phone */}
            <div className="admin-form-group">
              <label className="admin-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={16} /> Số điện thoại
              </label>
              <input type="text" className="admin-form-input"
                value={formData.dien_thoai}
                onChange={(e) => setFormData({ ...formData, dien_thoai: e.target.value })} />
            </div>

            {/* Address */}
            <div className="admin-form-group" style={{ gridColumn: '1 / span 2' }}>
              <label className="admin-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} /> Địa chỉ cửa hàng
              </label>
              <input type="text" className="admin-form-input"
                value={formData.dia_chi}
                onChange={(e) => setFormData({ ...formData, dia_chi: e.target.value })} />
            </div>

            {/* Description */}
            <div className="admin-form-group" style={{ gridColumn: '1 / span 2' }}>
              <label className="admin-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={16} /> Mô tả cửa hàng
              </label>
              <textarea className="admin-form-input" rows={4}
                value={formData.mo_ta}
                onChange={(e) => setFormData({ ...formData, mo_ta: e.target.value })}
                style={{ resize: 'vertical' }} />
            </div>

            {/* Policies */}
            <div className="admin-form-group" style={{ gridColumn: '1 / span 2' }}>
              <label className="admin-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={16} /> Chính sách cửa hàng
              </label>
              <textarea className="admin-form-input" rows={4}
                value={formData.chinh_sach}
                onChange={(e) => setFormData({ ...formData, chinh_sach: e.target.value })}
                style={{ resize: 'vertical' }} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24, borderTop: '1px solid var(--admin-border-color)', paddingTop: 24 }}>
            <button type="submit" disabled={saving}
              style={{ padding: '12px 24px', fontSize: 16, backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}>
              {saving ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={18} />}
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
