"use client";

import { useState, useEffect, useMemo } from 'react';
import { Search, X, Loader2, RefreshCw } from 'lucide-react';
import { adminFetch } from '../apiHelper';

export default function Chatbot() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [detailModal, setDetailModal] = useState<{ open: boolean; session: any; messages: any[]; loadingMsg: boolean }>({
    open: false, session: null, messages: [], loadingMsg: false,
  });

  const fetchSessions = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminFetch('/admin/chatbot/sessions');
      setSessions(data.data || []);
    } catch (err: any) {
      setError(err.message || 'Lỗi kết nối server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchSessions();
    const interval = setInterval(fetchSessions, 10000);
    return () => clearInterval(interval);
  }, []);

  const filteredSessions = useMemo(() => {
    return sessions.filter(s =>
      (s.nguoi_dung?.ho_ten || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.nguoi_dung?.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (!s.nguoi_dung && ('khách'.includes(search.toLowerCase()) || 'vãng lai'.includes(search.toLowerCase())))
    );
  }, [sessions, search]);

  const openDetail = async (session: any) => {
    setDetailModal({ open: true, session, messages: [], loadingMsg: true });
    try {
      const data = await adminFetch(`/admin/chatbot/sessions/${session.id}`);
      setDetailModal(prev => ({ ...prev, messages: data.data?.tin_nhan || [], loadingMsg: false }));
    } catch {
      setDetailModal(prev => ({ ...prev, loadingMsg: false }));
    }
  };

  const closeDetail = () => setDetailModal({ open: false, session: null, messages: [], loadingMsg: false });

  const formatDate = (s: string) => s ? new Date(s).toLocaleString('vi-VN') : '---';
  const formatTime = (s: string) => s ? new Date(s).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';

  if (loading && sessions.length === 0) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
      <span style={{ marginLeft: 12 }}>Đang tải phiên chat...</span>
    </div>
  );

  return (
    <div>
      {/* Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
        <button className="admin-btn admin-btn-outline" onClick={fetchSessions} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="admin-card" style={{ textAlign: 'center', padding: 48, marginBottom: 24 }}>
          <h3 style={{ color: 'var(--admin-danger)', fontWeight: 600, marginBottom: 8 }}>{error}</h3>
          <p style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>
            Hãy chắc chắn backend đang chạy và bạn đã đăng nhập admin.
          </p>
          <button className="admin-btn admin-btn-primary" style={{ marginTop: 16 }} onClick={fetchSessions}>
            Thử lại
          </button>
        </div>
      )}

      {!error && (
        <>
          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 24 }}>
            <div className="admin-card">
              <div style={{ color: 'var(--admin-text-muted)', fontSize: 13, fontWeight: 500 }}>Tổng phiên kết nối</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{sessions.length}</div>
            </div>
            <div className="admin-card">
              <div style={{ color: 'var(--admin-text-muted)', fontSize: 13, fontWeight: 500 }}>Đang hoạt động (Trực tuyến)</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--admin-success)', marginTop: 4 }}>
                {sessions.filter((s: any) => s.dang_hoat_dong).length}
              </div>
            </div>
            <div className="admin-card">
              <div style={{ color: 'var(--admin-text-muted)', fontSize: 13, fontWeight: 500 }}>Đã đăng nhập tài khoản</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--admin-primary)', marginTop: 4 }}>
                {sessions.filter((s: any) => !!s.nguoi_dung).length}
              </div>
            </div>
            <div className="admin-card">
              <div style={{ color: 'var(--admin-text-muted)', fontSize: 13, fontWeight: 500 }}>Đã kết thúc / Offline</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--admin-text-muted)', marginTop: 4 }}>
                {sessions.filter((s: any) => !s.dang_hoat_dong).length}
              </div>
            </div>
          </div>

          {/* Search */}
          <div style={{ marginBottom: 20, maxWidth: 420 }}>
            <div style={{ position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', top: 12, left: 12, color: 'var(--admin-text-muted)' }} />
              <input type="text" className="admin-form-input" style={{ paddingLeft: 40, margin: 0 }}
                placeholder="Tìm theo tên, email, hoặc khách vãng lai..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {/* Table or Empty */}
          {sessions.length === 0 ? (
            <div className="admin-card" style={{ textAlign: 'center', padding: 48 }}>
              <h3 style={{ color: 'var(--admin-text-muted)', fontWeight: 500 }}>Chưa có phiên chat nào</h3>
              <p style={{ color: 'var(--admin-text-muted)', fontSize: 14, marginTop: 8 }}>
                Dữ liệu sẽ hiển thị khi khách hàng hoặc thiết bị đăng nhập bắt đầu chat với bot.
              </p>
            </div>
          ) : (
            <div className="admin-table-container">
              <table>
                <thead>
                  <tr>
                    <th>Khách hàng / Thiết bị</th>
                    <th>Tương tác gần nhất</th>
                    <th>Thời gian bắt đầu</th>
                    <th>Số tin nhắn</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSessions.map((s: any) => (
                    <tr key={s.id}>
                      <td>
                        <div>
                          <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span>{s.nguoi_dung?.ho_ten || 'Khách truy cập website'}</span>
                            {s.nguoi_dung ? (
                              <span style={{ fontSize: 11, background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                                Đã đăng nhập
                              </span>
                            ) : (
                              <span style={{ fontSize: 11, background: '#f1f5f9', color: '#64748b', padding: '2px 8px', borderRadius: 4 }}>
                                Khách vãng lai
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                            {s.nguoi_dung?.email || (s.tin_nhan_cuoi ? `"${s.tin_nhan_cuoi.slice(0, 45)}..."` : 'Chưa gửi tin')}
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: 13, fontWeight: 500 }}>
                        {formatDate(s.thoi_gian_cuoi || s.bat_dau)}
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>
                        {formatDate(s.bat_dau)}
                      </td>
                      <td>
                        <span style={{ fontWeight: 600 }}>{s.so_tin_nhan ?? 0}</span>
                      </td>
                      <td>
                        {s.dang_hoat_dong ? (
                          <span className="admin-badge active" style={{ background: '#dcfce7', color: '#15803d', border: '1px solid #86efac', fontWeight: 700, padding: '4px 10px' }}>
                            Đang hoạt động
                          </span>
                        ) : (
                          <span className="admin-badge completed" style={{ background: '#f1f5f9', color: '#64748b', fontWeight: 500, padding: '4px 10px' }}>
                            Không hoạt động
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="admin-btn admin-btn-outline" style={{ padding: '6px 12px', fontSize: 12 }}
                          onClick={() => openDetail(s)}>
                          Xem hội thoại
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredSessions.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--admin-text-muted)' }}>
                      Không tìm thấy phiên chat phù hợp
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {detailModal.open && detailModal.session && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-content large" style={{ maxWidth: 680 }}>
            <div className="admin-modal-header">
              <div>
                <h3 className="admin-modal-title">Chi tiết phiên chat</h3>
                <div style={{ fontSize: 13, color: 'var(--admin-text-muted)', marginTop: 4 }}>
                  {formatDate(detailModal.session.bat_dau)}
                  {detailModal.session.ket_thuc && ` → ${formatDate(detailModal.session.ket_thuc)}`}
                </div>
              </div>
              <button className="admin-modal-close" onClick={closeDetail}><X size={20} /></button>
            </div>

            {/* Customer Info */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px',
              background: 'var(--admin-bg)', borderRadius: 8, marginBottom: 16, border: '1px solid var(--admin-border)'
            }}>
              <div>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{detailModal.session.nguoi_dung?.ho_ten || 'Khách vãng lai'}</span>
                  {detailModal.session.nguoi_dung ? (
                    <span style={{ fontSize: 11, background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                      Đã đăng nhập
                    </span>
                  ) : (
                    <span style={{ fontSize: 11, background: '#f1f5f9', color: '#64748b', padding: '2px 8px', borderRadius: 4 }}>
                      Chưa đăng nhập
                    </span>
                  )}
                </div>
                {detailModal.session.nguoi_dung?.email && (
                  <div style={{ fontSize: 13, color: 'var(--admin-text-muted)', marginTop: 2 }}>{detailModal.session.nguoi_dung.email}</div>
                )}
              </div>
              <span className={`admin-badge ${detailModal.session.dang_hoat_dong ? 'active' : 'completed'}`}>
                {detailModal.session.dang_hoat_dong ? 'Đang hoạt động' : 'Không hoạt động'}
              </span>
            </div>

            {/* Messages */}
            <div style={{
              height: 380, overflowY: 'auto', padding: '8px 4px',
              border: '1px solid var(--admin-border)', borderRadius: 8, background: '#f8fafc'
            }}>
              {detailModal.loadingMsg ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
                  <span style={{ marginLeft: 8, fontSize: 14 }}>Đang tải tin nhắn...</span>
                </div>
              ) : detailModal.messages.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--admin-text-muted)' }}>
                  <span style={{ fontSize: 14 }}>Chưa có tin nhắn trong phiên này</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '8px 12px' }}>
                  {detailModal.messages.map((msg: any) => {
                    const isBot = msg.nguoi_gui === 'bot';
                    return (
                      <div key={msg.id} style={{
                        display: 'flex', flexDirection: isBot ? 'row' : 'row-reverse', alignItems: 'flex-end', gap: 8
                      }}>
                        {/* Sender Label */}
                        <div style={{
                          fontSize: 11, fontWeight: 700,
                          color: isBot ? '#6366f1' : '#2563eb',
                          paddingBottom: 4
                        }}>
                          {isBot ? 'Bot' : 'Khách'}
                        </div>
                        {/* Bubble */}
                        <div style={{
                          maxWidth: '70%',
                          background: isBot ? '#ffffff' : '#2563eb',
                          color: isBot ? '#1e293b' : '#ffffff',
                          padding: '8px 14px', borderRadius: isBot ? '0 12px 12px 12px' : '12px 0 12px 12px',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                          fontSize: 14, lineHeight: 1.5,
                          border: isBot ? '1px solid #e2e8f0' : 'none',
                        }}>
                          <div>{msg.van_ban}</div>
                          <div style={{ fontSize: 11, marginTop: 4, opacity: 0.6, textAlign: isBot ? 'left' : 'right' }}>
                            {formatTime(msg.tao_luc)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="admin-modal-footer">
              <div style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>
                {detailModal.messages.length} tin nhắn
              </div>
              <button className="admin-btn admin-btn-outline" onClick={closeDetail}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
