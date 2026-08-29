"use client";

import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { Download, DollarSign, ShoppingBag, Package, Users, Loader2 } from 'lucide-react';
import { adminFetch } from './apiHelper';

interface Stats {
  totalRevenue: number;
  totalOrders: number;
  totalStock: number;
  totalUsers: number;
}

export default function Dashboard() {
  const [exportType, setExportType] = useState('all');
  const [stats, setStats] = useState<Stats>({ totalRevenue: 0, totalOrders: 0, totalStock: 0, totalUsers: 0 });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await adminFetch('/admin/statistics');
        setStats({
          totalRevenue: data.data.totalRevenue || 0,
          totalOrders: data.data.totalOrders || 0,
          totalStock: data.data.totalProducts || 0,
          totalUsers: data.data.totalUsers || 0,
        });
        setRecentOrders(data.data.recentOrders || []);
      } catch (err: any) {
        setError(err.message || 'Không thể tải dữ liệu');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleExportExcel = async () => {
    try {
      const wb = XLSX.utils.book_new();
      
      if (exportType === 'all' || exportType === 'revenue' || exportType === 'orders') {
        const ordersData = await adminFetch('/admin/orders');
        const orderList = ordersData.data || [];

        const filteredList = exportType === 'revenue' 
          ? orderList.filter((o: any) => o.trang_thai === 'hoan_thanh') 
          : orderList;

        const orderData = filteredList.map((o: any) => {
          const totalAmount = (o.items || []).reduce((sum: number, it: any) => sum + Number(it.thanh_tien || 0), 0);
          const delivery = o.thong_tin_thanh_toan?.thong_tin_giao_hang;
          const statusText = o.trang_thai === 'hoan_thanh' ? 'Đã giao (Hoàn thành)' : o.trang_thai === 'da_huy' ? 'Đã hủy' : o.trang_thai === 'dang_giao' ? 'Đang giao' : 'Chờ xử lý';

          return {
            'Mã Đơn Hàng': o.ma_don_hang,
            'Khách Hàng': delivery?.ho_ten || o.nguoi_dung?.ho_ten || '---',
            'Số Điện Thoại': delivery?.dien_thoai || o.nguoi_dung?.dien_thoai || '---',
            'Tổng Tiền (VNĐ)': totalAmount,
            'Trạng Thái': statusText,
            'Ngày Đặt': new Date(o.tao_luc).toLocaleString('vi-VN'),
          };
        });

        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(orderData), exportType === 'revenue' ? 'Doanh Thu Đã Giao' : 'Danh Sách Đơn Hàng');
      }

      if (exportType === 'all' || exportType === 'stock') {
        const statsData = [{ 'Tổng sản phẩm đang bán': stats.totalStock, 'Tổng người dùng': stats.totalUsers }];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(statsData), 'Tồn Kho & Người Dùng');
      }

      XLSX.writeFile(wb, `BaoCao_${exportType}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch {
      alert('Lỗi xuất Excel!');
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--admin-primary)' }} />
      <span style={{ marginLeft: 12 }}>Đang tải dữ liệu...</span>
    </div>
  );

  if (error) return (
    <div style={{ textAlign: 'center', padding: 40, color: 'var(--admin-danger)' }}>
      ⚠️ {error}
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 600, margin: 0 }}>Tổng quan</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <select 
            className="admin-form-input" 
            style={{ width: 200, margin: 0 }} 
            value={exportType} 
            onChange={(e) => setExportType(e.target.value)}
          >
            <option value="all">Tất cả</option>
            <option value="revenue">Tổng doanh thu</option>
            <option value="orders">Tổng đơn hàng</option>
            <option value="stock">Tổng sản phẩm còn lại</option>
          </select>
          <button className="admin-btn admin-btn-primary" onClick={handleExportExcel}>
            <Download size={18} /> Xuất Excel
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
        <div className="admin-card" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ padding: 16, backgroundColor: '#dbeafe', color: '#2563eb', borderRadius: '50%' }}>
            <DollarSign size={28} />
          </div>
          <div>
            <div style={{ color: 'var(--admin-text-muted)', fontSize: 14, fontWeight: 500 }}>Tổng doanh thu</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
              {Number(stats.totalRevenue).toLocaleString('vi-VN')} ₫
            </div>
          </div>
        </div>

        <div className="admin-card" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ padding: 16, backgroundColor: '#dcfce7', color: '#16a34a', borderRadius: '50%' }}>
            <ShoppingBag size={28} />
          </div>
          <div>
            <div style={{ color: 'var(--admin-text-muted)', fontSize: 14, fontWeight: 500 }}>Tổng đơn hàng</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{stats.totalOrders}</div>
          </div>
        </div>

        <div className="admin-card" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ padding: 16, backgroundColor: '#fef9c3', color: '#ca8a04', borderRadius: '50%' }}>
            <Package size={28} />
          </div>
          <div>
            <div style={{ color: 'var(--admin-text-muted)', fontSize: 14, fontWeight: 500 }}>Sản phẩm (hiển thị)</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{stats.totalStock}</div>
          </div>
        </div>

        <div className="admin-card" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ padding: 16, backgroundColor: '#f3e8ff', color: '#9333ea', borderRadius: '50%' }}>
            <Users size={28} />
          </div>
          <div>
            <div style={{ color: 'var(--admin-text-muted)', fontSize: 14, fontWeight: 500 }}>Tổng người dùng</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{stats.totalUsers}</div>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      {recentOrders.length > 0 && (
        <div className="admin-table-container" style={{ marginTop: 28 }}>
          <div className="admin-table-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 16 }}>5 Đơn hàng vừa đặt gần nhất</span>
            <span style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>Cập nhật theo thời gian thực</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Người mua</th>
                <th>Tổng tiền</th>
                <th>Thanh toán</th>
                <th>Trạng thái đơn</th>
                <th>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o: any) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 700, color: 'var(--admin-primary)' }}>{o.ma_don_hang}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.nguoi_dung?.ho_ten || 'Khách vãng lai'}</div>
                    <div style={{ fontSize: 12, color: 'var(--admin-text-muted)' }}>{o.nguoi_dung?.email || o.nguoi_dung?.dien_thoai || o.nguoi_dung?.so_dien_thoai || ''}</div>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--admin-danger)' }}>
                    {Number(o.tong_tien || 0).toLocaleString('vi-VN')} ₫
                  </td>
                  <td>
                    <span style={{ fontSize: 13, fontWeight: 500, color: o.trang_thai_thanh_toan === 'da_thanh_toan' ? 'var(--admin-success)' : '#d97706' }}>
                      {o.trang_thai_thanh_toan === 'da_thanh_toan' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                    </span>
                    <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                      {o.phuong_thuc_thanh_toan || 'COD'}
                    </div>
                  </td>
                  <td>
                    <span className={`admin-badge ${o.trang_thai === 'hoan_thanh' ? 'completed' : o.trang_thai === 'da_huy' ? 'cancelled' : 'pending'}`}>
                      {o.trang_thai === 'hoan_thanh' ? 'Hoàn thành' : o.trang_thai === 'da_huy' ? 'Đã hủy' : o.trang_thai === 'dang_giao' ? 'Đang giao' : 'Chờ xử lý'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>
                    {new Date(o.tao_luc).toLocaleString('vi-VN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
