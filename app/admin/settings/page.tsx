"use client";
import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';

import { adminFetch } from '../apiHelper';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    ten_cua_hang: '',
    so_dien_thoai: '',
    email: '',
    dia_chi: '',
    mo_ta: '',
    chinh_sach: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await adminFetch('/admin/settings');
        if (data && data.data) {
          setSettings({
            ten_cua_hang: data.data.ten_cua_hang || '',
            so_dien_thoai: data.data.so_dien_thoai || data.data.dien_thoai || '',
            email: data.data.email || '',
            dia_chi: data.data.dia_chi || '',
            mo_ta: data.data.mo_ta || '',
            chinh_sach: data.data.chinh_sach || '',
          });
        }
      } catch (err) {
        console.error('Failed to fetch settings', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSettings({ ...settings, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      const data = await adminFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...settings,
          dien_thoai: settings.so_dien_thoai,
        })
      });
      if (data && data.success) {
        alert('Cập nhật thông tin cửa hàng thành công!');
      } else {
        alert('Không thể lưu cài đặt.');
      }
    } catch (err: any) {
      console.error(err);
      alert('Lỗi: ' + (err.message || 'Không thể lưu cài đặt.'));
    }
  };

  if (loading) return <div className="p-6">Loading settings...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden max-w-4xl">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-800">Store Information & Settings</h2>
        <button onClick={handleSave} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
          <Save className="w-4 h-4" />
          Save Changes
        </button>
      </div>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Name</label>
            <input 
              type="text" 
              name="ten_cua_hang" 
              value={settings.ten_cua_hang || ''} 
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Contact</label>
            <input 
              type="email" 
              name="email" 
              value={settings.email || ''} 
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input 
              type="text" 
              name="so_dien_thoai" 
              value={settings.so_dien_thoai || ''} 
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Address</label>
            <input 
              type="text" 
              name="dia_chi" 
              value={settings.dia_chi || ''} 
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Description</label>
            <textarea 
              name="mo_ta" 
              value={settings.mo_ta || ''} 
              onChange={handleChange}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Policies (Return, Shipping, etc.)</label>
            <textarea 
              name="chinh_sach" 
              value={settings.chinh_sach || ''} 
              onChange={handleChange}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
