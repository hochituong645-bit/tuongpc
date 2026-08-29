"use client";
import React, { useEffect, useState, useMemo } from 'react';
import { Plus, Edit2, Trash2, Package, Search, ChevronLeft, ChevronRight, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { adminFetch } from '../apiHelper';

export default function AdminProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all, con_hang, sap_het_hang, het_hang, da_an
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<{ total: number; totalPages: number } | null>(null);
  const [stats, setStats] = useState({ total: 0, conHang: 0, sapHetHang: 0, hetHang: 0 });
  const [categories, setCategories] = useState<any[]>([]);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [toast, setToast] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    id: '',
    ten: '',
    sku: '',
    gia: 0,
    thuong_hieu: '',
    mo_ta_ngan: '',
    mo_ta: '',
    thong_so_ky_thuat: '',
    hien_thi: 1,
    danh_muc_ids: [] as string[],
    anh_san_pham: [] as string[],
    ton_kho: 0
  });

  const LIMIT = 20;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/products/categories');
      const json = await res.json();
      if (json.success) {
        setCategories(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch categories', err);
    }
  };

  const fetchProducts = async (currentPage = 1, currentSearch = '', currentStatus = 'all') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(LIMIT),
        status: currentStatus,
        ...(currentSearch ? { search: currentSearch } : {}),
      });
      const data = await adminFetch(`/admin/products?${params}`);
      if (data.success) {
        setProducts(data.data);
        setPagination(data.pagination);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch products', err);
      showToast('Lỗi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts(page, search, statusFilter);
  }, [page, search, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa sản phẩm này?')) return;
    try {
      const data = await adminFetch(`/admin/products/${id}`, {
        method: 'DELETE'
      });
      if (data.success) {
        showToast('Xóa sản phẩm thành công!');
        fetchProducts(page, search, statusFilter);
      }
    } catch (err: any) {
      showToast('Xóa thất bại: ' + err.message);
    }
  };

  const openAddModal = () => {
    setModalType('create');
    setFormData({
      id: '',
      ten: '',
      sku: 'SP-' + Math.floor(100000 + Math.random() * 900000).toString(),
      gia: 0,
      thuong_hieu: '',
      mo_ta_ngan: '',
      mo_ta: '',
      thong_so_ky_thuat: '',
      hien_thi: 1,
      danh_muc_ids: [],
      anh_san_pham: [''],
      ton_kho: 0
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: any) => {
    setModalType('edit');
    const catIds = product.danh_muc ? product.danh_muc.map((d: any) => d.id) : [];
    const imgs = product.anh_san_pham && product.anh_san_pham.length > 0
      ? product.anh_san_pham.map((a: any) => a.url)
      : [''];
    
    // Calculate total stock of all variants
    const totalStock = product.phien_ban ? product.phien_ban.reduce((sum: number, pb: any) => sum + (pb.ton_kho || 0), 0) : 0;

    setFormData({
      id: product.id,
      ten: product.ten,
      sku: product.sku,
      gia: Number(product.gia),
      thuong_hieu: product.thuong_hieu || '',
      mo_ta_ngan: product.mo_ta_ngan || '',
      mo_ta: product.mo_ta || '',
      thong_so_ky_thuat: product.thong_so_ky_thuat || '',
      hien_thi: product.hien_thi,
      danh_muc_ids: catIds,
      anh_san_pham: imgs,
      ton_kho: totalStock
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Filter empty image URLs
    const filteredImages = formData.anh_san_pham.filter(url => url.trim() !== '');

    const payload = {
      ...formData,
      anh_san_pham: filteredImages
    };

    try {
      let data;
      if (modalType === 'create') {
        data = await adminFetch('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        showToast('Thêm sản phẩm thành công!');
      } else {
        data = await adminFetch(`/admin/products/${formData.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        showToast('Cập nhật sản phẩm thành công!');
      }

      if (data.success) {
        setIsModalOpen(false);
        fetchProducts(page, search, statusFilter);
      }
    } catch (err: any) {
      showToast('Lỗi: ' + err.message);
    }
  };

  const handleAddImageUrl = () => {
    setFormData({
      ...formData,
      anh_san_pham: [...formData.anh_san_pham, '']
    });
  };

  const handleImageChange = (index: number, val: string) => {
    const newImgs = [...formData.anh_san_pham];
    newImgs[index] = val;
    setFormData({ ...formData, anh_san_pham: newImgs });
  };

  const handleRemoveImageUrl = (index: number) => {
    const newImgs = formData.anh_san_pham.filter((_, i) => i !== index);
    setFormData({ ...formData, anh_san_pham: newImgs.length > 0 ? newImgs : [''] });
  };

  const autoDetectFields = (name: string) => {
    const lowerName = name.toLowerCase();

    // 1. Auto-detect Brand
    const brands = [
      { name: 'ASUS', keys: ['asus', 'rog', 'tuf', 'vivobook', 'zenbook'] },
      { name: 'Logitech', keys: ['logitech', 'logi'] },
      { name: 'Corsair', keys: ['corsair'] },
      { name: 'Samsung', keys: ['samsung'] },
      { name: 'Dell', keys: ['dell', 'xps', 'inspiron', 'latitude'] },
      { name: 'Lenovo', keys: ['lenovo', 'thinkpad', 'legion'] },
      { name: 'MSI', keys: ['msi'] },
      { name: 'Intel', keys: ['intel', 'core i'] },
      { name: 'AMD', keys: ['amd', 'ryzen', 'radeon'] },
      { name: 'Gigabyte', keys: ['gigabyte', 'aorus'] },
      { name: 'Razer', keys: ['razer'] },
      { name: 'LG', keys: ['lg', 'ultragear'] },
      { name: 'Kingston', keys: ['kingston', 'hyperx'] },
    ];

    let detectedBrand = formData.thuong_hieu;
    for (const b of brands) {
      if (b.keys.some(k => lowerName.includes(k))) {
        detectedBrand = b.name;
        break;
      }
    }

    // 2. Auto-detect Categories
    const categoryKeywords: Record<string, string[]> = {
      'laptop': ['laptop', 'zenbook', 'vivobook', 'strix', 'xps', 'thinkpad'],
      'ban-phim': ['keyboard', 'bàn phím', 'k100', 'keychron', 'varmilo', 'akko'],
      'chuot': ['mouse', 'chuột', 'g pro', 'superlight', 'razer deathadder', 'g502'],
      'man-hinh': ['monitor', 'màn hình', 'ultragear', 'display'],
      'tai-nghe': ['headset', 'tai nghe', 'headphone', 'blackshark', 'soundbar'],
      'linh-kien': ['gpu', 'vga', 'rtx', 'rx', 'cpu', 'core i', 'ryzen', 'ssd', 'ram', 'mainboard', 'nguồn', 'psu', 'hỗn hợp'],
      'may-tinh': ['pc', 'máy tính bộ', 'case', 'vỏ case'],
    };

    const detectedCatIds = [...formData.danh_muc_ids];
    
    categories.forEach(cat => {
      const slug = cat.slug?.toLowerCase() || '';
      const nameCat = cat.ten?.toLowerCase() || '';
      const keywords = categoryKeywords[slug] || [];
      
      const isMatch = (nameCat && lowerName.includes(nameCat)) || keywords.some(k => lowerName.includes(k));
      if (isMatch) {
        if (!detectedCatIds.includes(cat.id)) {
          detectedCatIds.push(cat.id);
        }
      }
    });

    setFormData(prev => ({
      ...prev,
      ten: name,
      thuong_hieu: detectedBrand,
      danh_muc_ids: detectedCatIds
    }));
  };

  const handleLocalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setFormData(prev => {
          const currentImgs = [...prev.anh_san_pham];
          if (currentImgs.length === 1 && currentImgs[0] === '') {
            currentImgs[0] = base64String;
          } else {
            currentImgs.push(base64String);
          }
          return {
            ...prev,
            anh_san_pham: currentImgs
          };
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const handleCategoryToggle = (catId: string) => {
    const current = [...formData.danh_muc_ids];
    const index = current.indexOf(catId);
    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push(catId);
    }
    setFormData({ ...formData, danh_muc_ids: current });
  };

  const formatCurrency = (value: any) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseFloat(value || 0));

  return (
    <div>
      {toast && (
        <div style={{ position: 'fixed', bottom: 32, right: 32, background: 'var(--admin-success)', color: 'white', padding: '12px 24px', borderRadius: 8, boxShadow: 'var(--admin-shadow-lg)', zIndex: 1100 }}>
          {toast}
        </div>
      )}

      {/* Header section matching user layout */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: 'var(--admin-text-main)' }}>SẢN PHẨM</h2>
        <button className="admin-btn admin-btn-primary" onClick={openAddModal} style={{ borderRadius: '8px', fontWeight: 'bold' }}>
          <Plus size={18} />
          Thêm sản phẩm
        </button>
      </div>

      {/* Stats Cards Row matching user sketch */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 24 }}>
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Tổng số sản phẩm</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{stats.total}</div>
        </div>
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Còn hàng</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-success)', marginTop: 4 }}>{stats.conHang}</div>
        </div>
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Sắp hết hàng</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-warning)', marginTop: 4 }}>{stats.sapHetHang}</div>
        </div>
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>Hết hàng</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--admin-danger)', marginTop: 4 }}>{stats.hetHang}</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <form onSubmit={handleSearch} style={{ position: 'relative', flex: 1, minWidth: 280, display: 'flex', gap: 8 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', top: 12, left: 12, color: 'var(--admin-text-muted)' }} />
            <input
              type="text"
              className="admin-form-input"
              style={{ paddingLeft: 40, margin: 0 }}
              placeholder="Tìm theo tên, thương hiệu, SKU..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary">Tìm</button>
          {search && (
            <button type="button" onClick={() => { setSearchInput(''); setSearch(''); setPage(1); }}
              className="admin-btn admin-btn-outline" style={{ color: 'var(--admin-danger)', borderColor: 'rgba(239,68,68,0.2)' }}>
              Xóa lọc
            </button>
          )}
        </form>

        <select
          className="admin-form-input"
          style={{ width: 220, margin: 0, cursor: 'pointer' }}
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="con_hang">Còn hàng (&gt; 5)</option>
          <option value="sap_het_hang">Sắp hết hàng (1 - 5)</option>
          <option value="het_hang">Hết hàng (0)</option>
          <option value="da_an">Đã ẩn (Không hiển thị)</option>
        </select>
      </div>

      {/* Table Container */}
      <div className="admin-table-container">
        <table>
          <thead>
            <tr>
              <th style={{ width: '60px', textAlign: 'center' }}>STT</th>
              <th style={{ width: '80px' }}>Ảnh</th>
              <th>Thông tin sản phẩm</th>
              <th>Danh mục</th>
              <th>Giá</th>
              <th>Tồn kho</th>
              <th style={{ textAlign: 'right', width: '120px' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--admin-text-muted)' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10 }}>
                    <Loader2 className="spin" size={20} />
                    <span>Đang tải danh sách sản phẩm...</span>
                  </div>
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--admin-text-muted)' }}>
                  Không tìm thấy sản phẩm nào.
                </td>
              </tr>
            ) : products.map((product, index) => {
              const displayIndex = (page - 1) * LIMIT + index + 1;
              const mainImage = product.anh_san_pham?.[0]?.url;
              const cats = product.danh_muc ? product.danh_muc.map((d: any) => d.ten).join(', ') : '---';
              
              // Calculate total stock of all variants
              const totalStock = product.phien_ban ? product.phien_ban.reduce((sum: number, pb: any) => sum + (pb.ton_kho || 0), 0) : 0;

              return (
                <tr key={product.id}>
                  <td style={{ textAlign: 'center', color: 'var(--admin-text-muted)' }}>{displayIndex}</td>
                  <td>
                    <div style={{ width: 48, height: 48, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px solid var(--admin-border-color)', background: '#f8fafc' }}>
                      {mainImage ? (
                        <img src={mainImage} alt={product.ten} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : (
                        <Package size={20} style={{ color: 'var(--admin-text-muted)' }} />
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--admin-text-main)', fontSize: 14, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>{product.ten}</div>
                    <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: 12, color: 'var(--admin-text-muted)' }}>
                      <span>SKU: <strong style={{ color: 'var(--admin-text-main)' }}>{product.sku}</strong></span>
                      <span>Thương hiệu: <strong style={{ color: 'var(--admin-text-main)' }}>{product.thuong_hieu || 'N/A'}</strong></span>
                    </div>
                  </td>
                  <td style={{ fontSize: 13, color: 'var(--admin-text-main)' }}>{cats || 'Chưa phân loại'}</td>
                  <td style={{ fontWeight: 600, color: 'var(--admin-primary)', fontSize: 14 }}>{formatCurrency(product.gia)}</td>
                  <td>
                    <span className={`admin-badge ${totalStock > 5 ? 'active' : totalStock > 0 ? 'pending' : 'locked'}`} style={{ minWidth: 80, textAlign: 'center' }}>
                      {totalStock} sp
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="admin-btn admin-btn-outline" style={{ padding: '6px', color: 'var(--admin-primary)' }} onClick={() => openEditModal(product)} title="Sửa">
                        <Edit2 size={16} />
                      </button>
                      <button className="admin-btn admin-btn-outline" style={{ padding: '6px', color: 'var(--admin-danger)' }} onClick={() => handleDelete(product.id)} title="Xóa">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: 24 }}>
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="admin-btn admin-btn-outline"
            style={{ padding: '8px 12px', borderRadius: '8px', cursor: page === 1 ? 'not-allowed' : 'pointer' }}
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ color: 'var(--admin-text-muted)', fontSize: '14px' }}>
            Trang {page} / {pagination.totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
            disabled={page === pagination.totalPages}
            className="admin-btn admin-btn-outline"
            style={{ padding: '8px 12px', borderRadius: '8px', cursor: page === pagination.totalPages ? 'not-allowed' : 'pointer' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-content large" style={{ width: '90%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">
                {modalType === 'create' ? 'Thêm Sản Phẩm Mới' : 'Cập Nhật Sản Phẩm'}
              </h3>
              <button className="admin-modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                
                {/* Left Column */}
                <div>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Tên sản phẩm <span style={{ color: 'var(--admin-danger)' }}>*</span></label>
                    <input type="text" className="admin-form-input" required
                      value={formData.ten} onChange={e => autoDetectFields(e.target.value)} />
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="admin-form-group">
                      <label className="admin-form-label">Mã SKU <span style={{ color: 'var(--admin-danger)' }}>*</span></label>
                      <input type="text" className="admin-form-input" required
                        value={formData.sku} onChange={e => setFormData({ ...formData, sku: e.target.value })} />
                    </div>
                    <div className="admin-form-group">
                      <label className="admin-form-label">Thương hiệu</label>
                      <input type="text" className="admin-form-input"
                        value={formData.thuong_hieu} onChange={e => setFormData({ ...formData, thuong_hieu: e.target.value })} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="admin-form-group">
                      <label className="admin-form-label">Giá bán (VND) <span style={{ color: 'var(--admin-danger)' }}>*</span></label>
                      <input type="number" className="admin-form-input" required min={0}
                        value={formData.gia === 0 ? '' : formData.gia} onChange={e => setFormData({ ...formData, gia: e.target.value ? Number(e.target.value) : 0 })} />
                    </div>
                    <div className="admin-form-group">
                      <label className="admin-form-label">Tồn kho ban đầu</label>
                      <input type="number" className="admin-form-input" min={0}
                        value={formData.ton_kho === 0 ? '' : formData.ton_kho} onChange={e => setFormData({ ...formData, ton_kho: e.target.value ? Number(e.target.value) : 0 })} />
                    </div>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Mô tả ngắn</label>
                    <input type="text" className="admin-form-input"
                      value={formData.mo_ta_ngan} onChange={e => setFormData({ ...formData, mo_ta_ngan: e.target.value })} />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Mô tả chi tiết</label>
                    <textarea className="admin-form-input" rows={4} style={{ resize: 'vertical' }}
                      value={formData.mo_ta} onChange={e => setFormData({ ...formData, mo_ta: e.target.value })} />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Thông số kỹ thuật</label>
                    <textarea className="admin-form-input" rows={4} style={{ resize: 'vertical' }}
                      placeholder="Nhập thông số kỹ thuật (Ví dụ: CPU: Core i7, RAM: 16GB...)"
                      value={formData.thong_so_ky_thuat} onChange={e => setFormData({ ...formData, thong_so_ky_thuat: e.target.value })} />
                  </div>
                </div>

                {/* Right Column */}
                <div>
                  <div className="admin-form-group">
                    <label className="admin-form-label" style={{ marginBottom: 12 }}>Danh mục sản phẩm</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, maxHeight: '180px', overflowY: 'auto', padding: '12px', border: '1px solid var(--admin-border-color)', borderRadius: 'var(--admin-radius-sm)', background: '#f8fafc' }}>
                      {categories.map(cat => {
                        const isChecked = formData.danh_muc_ids.includes(cat.id);
                        return (
                          <label key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '13px', cursor: 'pointer', userSelect: 'none' }}>
                            <input type="checkbox" checked={isChecked} onChange={() => handleCategoryToggle(cat.id)} style={{ cursor: 'pointer' }} />
                            <span>{cat.ten}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Trạng thái hiển thị</label>
                    <select className="admin-form-input"
                      value={formData.hien_thi} onChange={e => setFormData({ ...formData, hien_thi: Number(e.target.value) })}>
                      <option value={1}>Cho phép hiển thị</option>
                      <option value={0}>Ẩn sản phẩm</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <label className="admin-form-label" style={{ margin: 0 }}>Hình ảnh sản phẩm</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {/* File input button */}
                        <label className="admin-btn admin-btn-outline" style={{ padding: '4px 8px', fontSize: '12px', gap: 4, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                          <ImageIcon size={14} /> Chọn từ máy
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            style={{ display: 'none' }}
                            onChange={handleLocalImageUpload}
                          />
                        </label>
                        <button type="button" className="admin-btn admin-btn-outline" style={{ padding: '4px 8px', fontSize: '12px', gap: 4 }} onClick={handleAddImageUrl}>
                          <Plus size={14} /> Thêm URL
                        </button>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '200px', overflowY: 'auto', paddingRight: 4 }}>
                      {formData.anh_san_pham.map((url, index) => {
                        const isBase64 = url.startsWith('data:image/');
                        return (
                          <div key={index} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {/* Thumbnail preview */}
                            <div style={{ width: 38, height: 38, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px solid var(--admin-border-color)', background: '#f8fafc', flexShrink: 0 }}>
                              {url ? (
                                <img src={url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                              ) : (
                                <ImageIcon size={16} style={{ color: 'var(--admin-text-muted)' }} />
                              )}
                            </div>
                            
                            {/* Input field */}
                            {isBase64 ? (
                              <input type="text" className="admin-form-input" style={{ margin: 0, background: '#f1f5f9', cursor: 'default' }}
                                readOnly value="[Ảnh tải lên từ thiết bị]" />
                            ) : (
                              <input type="text" className="admin-form-input" style={{ margin: 0 }}
                                placeholder="Nhập URL ảnh..." value={url} onChange={e => handleImageChange(index, e.target.value)} />
                            )}

                            {/* Delete button */}
                            <button type="button" className="admin-btn admin-btn-outline" style={{ padding: '8px', color: 'var(--admin-danger)' }}
                              onClick={() => handleRemoveImageUrl(index)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

              </div>

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setIsModalOpen(false)}>
                  Hủy bỏ
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  {modalType === 'create' ? 'Tạo sản phẩm' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
