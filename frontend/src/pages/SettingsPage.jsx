import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Settings, Save } from 'lucide-react';

const SettingsPage = () => {
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    shopName: '',
    address: '',
    phone: '',
    email: '',
    currency: 'Rs.',
    receiptFooter: '',
    taxRate: '0',
    enableTax: false,
    lowStockThreshold: '5',
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings');
      if (res.data) {
        setFormData({
          shopName: res.data.shopName || '',
          address: res.data.address || '',
          phone: res.data.phone || '',
          email: res.data.email || '',
          currency: res.data.currency || 'Rs.',
          receiptFooter: res.data.receiptFooter || '',
          taxRate: res.data.taxRate || 0,
          enableTax: res.data.enableTax || false,
          lowStockThreshold: res.data.lowStockThreshold || 5,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put('/settings', formData);
      alert('Shop settings updated successfully!');
    } catch (err) {
      alert('Error updating shop settings');
    }
  };

  return (
    <div className="max-w-2xl mx-auto glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
        <div className="p-2 bg-indigo-950 border border-indigo-700/50 rounded-xl text-indigo-400">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-base text-white">Shop & POS System Configuration</h3>
          <p className="text-xs text-slate-400">Manage store address, contact details, thermal receipt footer & tax settings</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block text-slate-300 font-semibold mb-1">Shop Name</label>
          <input
            type="text"
            required
            value={formData.shopName}
            onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
            <input
              type="text"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-slate-300 font-semibold mb-1">Shop Address</label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Currency Symbol</label>
            <input
              type="text"
              value={formData.currency}
              onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Default Low Stock Threshold Alert</label>
            <input
              type="number"
              value={formData.lowStockThreshold}
              onChange={(e) => setFormData({ ...formData, lowStockThreshold: e.target.value })}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>
        </div>

        <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200">Enable Tax Calculation</span>
            <input
              type="checkbox"
              checked={formData.enableTax}
              onChange={(e) => setFormData({ ...formData, enableTax: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
          </div>

          {formData.enableTax && (
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Tax Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={formData.taxRate}
                onChange={(e) => setFormData({ ...formData, taxRate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-slate-300 font-semibold mb-1">Receipt Footer Message</label>
          <textarea
            rows="2"
            value={formData.receiptFooter}
            onChange={(e) => setFormData({ ...formData, receiptFooter: e.target.value })}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
          ></textarea>
        </div>

        <button
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" /> Save Configuration Settings
        </button>
      </form>
    </div>
  );
};

export default SettingsPage;
