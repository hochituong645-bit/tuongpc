"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, Tags, ShoppingCart, MessageSquare, Settings, Bell, Search, LogOut, Package, Image as ImageIcon } from 'lucide-react';
import './admin.css'; // Global admin styles

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isClient, setIsClient] = useState(false);
  
  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setIsClient(true);
    const auth = sessionStorage.getItem('adminAuth');
    if (auth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: username, mat_khau: password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || 'Đăng nhập thất bại');
        return;
      }

      if (data.user?.vai_tro !== 'admin') {
        setError('Tài khoản không có quyền truy cập Admin');
        return;
      }

      sessionStorage.setItem('adminAuth', 'true');
      sessionStorage.setItem('adminToken', data.token);
      sessionStorage.setItem('adminUser', JSON.stringify(data.user));
      setIsAuthenticated(true);
    } catch {
      setError('Không thể kết nối đến server. Vui lòng thử lại!');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminAuth');
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('adminUser');
    setIsAuthenticated(false);
  };

  const menuItems = [
    { path: '/admin', name: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { path: '/admin/products', name: 'Sản phẩm', icon: <Package size={20} /> },
    { path: '/admin/users', name: 'Người dùng', icon: <Users size={20} /> },
    { path: '/admin/promotions', name: 'Khuyến mãi', icon: <Tags size={20} /> },
    { path: '/admin/orders', name: 'Đơn hàng', icon: <ShoppingCart size={20} /> },
    { path: '/admin/chatbot', name: 'Chatbot', icon: <MessageSquare size={20} /> },
    { path: '/admin/store-info', name: 'Cửa hàng', icon: <Settings size={20} /> },
    { path: '/admin/ads', name: 'Quảng cáo', icon: <ImageIcon size={20} /> },
  ];

  const getTitle = () => {
    switch (pathname) {
      case '/admin': return 'Tổng quan';
      case '/admin/products': return 'Quản lý sản phẩm';
      case '/admin/users': return 'Quản lý người dùng';
      case '/admin/promotions': return 'Quản lý khuyến mãi';
      case '/admin/orders': return 'Quản lý đơn hàng';
      case '/admin/chatbot': return 'Quản lý Chatbot';
      case '/admin/store-info': return 'Thông tin cửa hàng';
      case '/admin/ads': return 'Quản lý Banners & Quảng cáo';
      default: return 'Admin Dashboard';
    }
  };

  if (!isClient) return null; // Avoid hydration mismatch

  if (!isAuthenticated) {
    return (
      <div className="admin-body-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--admin-bg-color)' }}>
        <div className="admin-card" style={{ width: '100%', maxWidth: 400, padding: '40px 32px' }}>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div className="admin-avatar" style={{ width: 64, height: 64, margin: '0 auto 16px', fontSize: 24 }}>A</div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Tài khoản admin</h2>
          </div>
          
          <form onSubmit={handleLogin}>
            <div className="admin-form-group">
              <label className="admin-form-label">Tên đăng nhập</label>
              <input 
                type="text" 
                className="admin-form-input" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Mật khẩu</label>
              <input 
                type="password" 
                className="admin-form-input" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            
            {error && (
              <div style={{ color: 'var(--admin-danger)', fontSize: 14, marginBottom: 16, textAlign: 'center' }}>
                {error}
              </div>
            )}
            
            <button 
              type="submit" 
              className="admin-btn admin-btn-primary" 
              style={{ 
                width: '100%', 
                justifyContent: 'center', 
                padding: '12px',
                marginTop: '16px',
                backgroundColor: '#2563eb', // Explicit color to override Tailwind if needed
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '16px'
              }}
            >
              Đăng nhập
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-body-wrapper">
      <div className="admin-layout">
        {/* Sidebar */}
        <div className="admin-sidebar">
          <div className="admin-sidebar-header">
            <div className="admin-avatar" style={{ width: 32, height: 32, fontSize: 16 }}>A</div>
            Admin Panel
          </div>
          <div className="admin-sidebar-nav">
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link 
                  key={item.path} 
                  href={item.path}
                  className={`admin-nav-item ${isActive ? 'active' : ''}`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="admin-main-content">
          <header className="admin-header">
            <div className="admin-header-title">{getTitle()}</div>
            <div className="admin-header-user">
              <button style={{ padding: '8px', color: 'var(--admin-text-muted)' }} title="Tìm kiếm">
                <Search size={20} />
              </button>
              <button style={{ padding: '8px', color: 'var(--admin-text-muted)', position: 'relative' }} title="Thông báo">
                <Bell size={20} />
                <span style={{
                  position: 'absolute', top: 6, right: 6, width: 8, height: 8, 
                  backgroundColor: 'var(--admin-danger)', borderRadius: '50%'
                }}></span>
              </button>
              <button 
                onClick={handleLogout}
                style={{ padding: '8px', color: 'var(--admin-danger)', display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }} 
                title="Đăng xuất"
              >
                <LogOut size={20} />
              </button>
            </div>
          </header>
          
          <div className="admin-page-container">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
