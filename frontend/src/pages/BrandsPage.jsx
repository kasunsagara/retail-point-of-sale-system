import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Award, Trash2 } from 'lucide-react';

const BrandsPage = () => {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchBrands();
  }, []);

  const fetchBrands = async () => {
    setLoading(true);
    try {
      const res = await api.get('/brands');
      setBrands(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/brands', { name, description });
      setName('');
      setDescription('');
      fetchBrands();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating brand');
    }
  };

  const handleDeactivate = async (id) => {
    if (window.confirm('Deactivate this brand?')) {
      try {
        await api.delete(`/brands/${id}`);
        fetchBrands();
      } catch (err) {
        alert('Error deactivating brand');
      }
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="glass-panel p-5 rounded-2xl border border-slate-800 h-fit">
        <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-400" /> Create Brand
        </h3>
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Brand Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Coca-Cola, Nestle"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Description</label>
            <textarea
              rows="3"
              placeholder="Brand information..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
            ></textarea>
          </div>
          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl shadow-lg transition"
          >
            Save Brand
          </button>
        </form>
      </div>

      <div className="md:col-span-2 glass-panel p-5 rounded-2xl border border-slate-800">
        <h3 className="font-bold text-sm text-white mb-4">Brands List</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-semibold">
                <th className="py-3 px-4">Brand Name</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="3" className="py-6 text-center text-slate-400">Loading...</td>
                </tr>
              ) : (
                brands.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-4 font-semibold text-white">{b.name}</td>
                    <td className="py-3 px-4 text-slate-400">{b.description || '-'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDeactivate(b._id)}
                        className="text-slate-400 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BrandsPage;
