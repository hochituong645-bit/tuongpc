"use client";

import { useState, useEffect, useMemo } from 'react';
import { Search, Lock, Unlock, Trash2, X, Loader2 } from 'lucide-react';
import { adminFetch } from '../apiHelper';

export default function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toast, setToast] = useState('');

  const [deleteModal, setDeleteModal] = useState({ open: false, userId: '' });
  const [lockModal, setLockModal] = useState({ open: false, userId: '', currentRole: '' });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchUsers = async () => {
    try {
      const data = await adminFetch('/admin/users');
      setUsers(data.data || []);
    } catch (err: any) {
      setError(err.message || 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchSearch = (u.ho_ten || '').toLowerCase().includes(search.toLowerCase()) ||
                          (u.email || '').toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'All' || u.vai_tro === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [users, search, statusFilter]);

  const handleDelete = async () => {
    try {
      await adminFetch(`/admin/users/${deleteModal.userId}`, { method: 'DELETE' });
      setUsers(users.filter(u => u.id !== deleteModal.userId));
      setDeleteModal({ open: false, userId: '' });
      showToast('Đã xóa người dùng!');
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    }
  };

  const handleToggleRole = async () => {
    const newRole = lockModal.currentRole === 'admin' ? 'customer' : 'admin';
    try {
      await adminFetch(`/admin/users/${lockModal.userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ vai_tro: newRole }),
      });
      setUsers(users.map(u => u.id === lockModal.userId ? { ...u, vai_tro: newRole } : u));
      setLockModal({ open: false, userId: '', currentRole: '' });
      showToast('Đã cập nhật vai trò!');
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('vi-VN');
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
      <span style={{ marginLeft: 12 }}>Đang tải dữ liệu...</span>
    </div>
  );

  if (error) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--admin-danger)' }}>⚠️ {error}</div>;

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 24 }}>Quản lý người dùng</h2>

      {toast && (
        <div style={{ position: 'fixed', bottom: 32, right: 32, background: 'var(--admin-success)', color: 'white', padding: '12px 24px', borderRadius: 8, boxShadow: 'var(--admin-shadow-lg)', zIndex: 1100 }}>
          {toast}
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, marginBottom: 24 }}>
        <div className="admin-card">
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Tổng người dùng</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{users.length}</div>
        </div>
        <div className="admin-card">
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Admin</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-primary)' }}>{users.filter(u => u.vai_tro === 'admin').length}</div>
        </div>
        <div className="admin-card">
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Khách hàng</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-success)' }}>{users.filter(u => u.vai_tro === 'customer').length}</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
          <Search size={18} style={{ position: 'absolute', top: 12, left: 12, color: 'var(--admin-text-muted)' }} />
          <input type="text" className="admin-form-input" style={{ paddingLeft: 40, margin: 0 }}
            placeholder="Tìm theo tên hoặc email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="admin-form-input" style={{ width: 200, margin: 0 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">Tất cả vai trò</option>
          <option value="admin">Admin</option>
          <option value="customer">Customer</option>
        </select>
      </div>

      {/* Table */}
      <div className="admin-table-container">
        <table>
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Điện thoại</th>
              <th>Vai trò</th>
              <th>Ngày tạo</th>
              <th style={{ textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(u => (
              <tr key={u.id}>
                <td style={{ fontWeight: 500 }}>{u.ho_ten || '(Chưa có tên)'}</td>
                <td>{u.email}</td>
                <td style={{ color: 'var(--admin-text-muted)' }}>{u.dien_thoai || '---'}</td>
                <td>
                  <span className={`admin-badge ${u.vai_tro === 'admin' ? 'processing' : 'active'}`}>
                    {u.vai_tro}
                  </span>
                </td>
                <td style={{ color: 'var(--admin-text-muted)' }}>{formatDate(u.tao_luc)}</td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button className="admin-btn admin-btn-outline" style={{ padding: '6px', color: 'var(--admin-warning)' }}
                      title={u.vai_tro === 'admin' ? 'Hạ xuống Customer' : 'Nâng lên Admin'}
                      onClick={() => setLockModal({ open: true, userId: u.id, currentRole: u.vai_tro })}>
                      {u.vai_tro === 'admin' ? <Lock size={16} /> : <Unlock size={16} />}
                    </button>
                    <button className="admin-btn admin-btn-outline" style={{ padding: '6px', color: 'var(--admin-danger)' }}
                      title="Xóa" onClick={() => setDeleteModal({ open: true, userId: u.id })}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--admin-text-muted)' }}>Không tìm thấy người dùng</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Delete Modal */}
      {deleteModal.open && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-content">
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Xác nhận xóa</h3>
              <button className="admin-modal-close" onClick={() => setDeleteModal({ open: false, userId: '' })}><X size={20} /></button>
            </div>
            <p>Bạn có chắc chắn muốn xóa người dùng này không? Hành động này không thể hoàn tác.</p>
            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn-outline" onClick={() => setDeleteModal({ open: false, userId: '' })}>Hủy</button>
              <button className="admin-btn admin-btn-danger" onClick={handleDelete}>Xóa người dùng</button>
            </div>
          </div>
        </div>
      )}

      {/* Role Modal */}
      {lockModal.open && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-content">
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Thay đổi vai trò</h3>
              <button className="admin-modal-close" onClick={() => setLockModal({ open: false, userId: '', currentRole: '' })}><X size={20} /></button>
            </div>
            <p>Bạn có muốn {lockModal.currentRole === 'admin' ? 'hạ xuống Customer' : 'nâng lên Admin'} cho tài khoản này?</p>
            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn-outline" onClick={() => setLockModal({ open: false, userId: '', currentRole: '' })}>Hủy</button>
              <button className="admin-btn admin-btn-primary" onClick={handleToggleRole}>Xác nhận</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
