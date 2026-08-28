import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Truck, Plus, Trash2, X } from 'lucide-react';

const PurchasesPage = () => {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Purchase Order Form State
  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [purRes, supRes, prodRes] = await Promise.all([
        api.get('/purchases'),
        api.get('/suppliers'),
        api.get('/products?pageSize=100'),
      ]);
      setPurchases(purRes.data);
      setSuppliers(supRes.data);
      setProducts(prodRes.data.products);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = () => {
    if (products.length === 0) return;
    setItems([
      ...items,
      {
        product: products[0]._id,
        quantity: 1,
        unitCost: products[0].purchasePrice || 0,
      },
    ]);
  };

  const handleRemoveItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    if (field === 'product') {
      const selected = products.find((p) => p._id === value);
      if (selected) {
        updated[index].unitCost = selected.purchasePrice;
      }
    }
    setItems(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      alert('Add at least one product item');
      return;
    }

    try {
      await api.post('/purchases', {
        supplier: supplierId,
        status: 'Received',
        items,
        notes,
      });
      setShowModal(false);
      setSupplierId('');
      setItems([]);
      setNotes('');
      fetchData();
      alert('Purchase order processed & inventory restocked successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing purchase order');
    }
  };

  const totalPurchaseCost = items.reduce(
    (acc, item) => acc + (Number(item.quantity) || 0) * (Number(item.unitCost) || 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <Truck className="w-5 h-5 text-indigo-400" /> Supplier Purchase Orders
        </h3>
        <button
          onClick={() => {
            if (suppliers.length > 0) setSupplierId(suppliers[0]._id);
            handleAddItem();
            setShowModal(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg transition flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Purchase Order
        </button>
      </div>

      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-semibold uppercase">
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Total Amount</th>
                <th className="py-3 px-4">Created By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">Loading purchase orders...</td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-300">{p.purchaseNumber}</td>
                    <td className="py-3 px-4 text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4 font-semibold text-white">{p.supplier?.name}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="bg-emerald-950 text-emerald-400 border border-emerald-800/50 px-2 py-0.5 rounded text-[10px] font-bold">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-400">
                      Rs. {p.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-slate-300">{p.createdBy?.name || 'Admin'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE PURCHASE MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="glass-panel w-full max-w-2xl rounded-2xl p-6 border border-slate-800 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h3 className="font-bold text-sm text-white">Create Purchase Order (Stock In)</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1 rounded bg-slate-900">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Select Supplier</label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
                >
                  {suppliers.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.companyName || 'Supplier'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Purchase Items List */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-slate-300 font-semibold">Purchase Items</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-bold"
                  >
                    + Add Item Row
                  </button>
                </div>

                {items.map((item, index) => (
                  <div key={index} className="flex gap-2 items-center bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                    <select
                      value={item.product}
                      onChange={(e) => handleItemChange(index, 'product', e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                    >
                      {products.map((prod) => (
                        <option key={prod._id} value={prod._id}>
                          {prod.name} (SKU: {prod.sku})
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                      className="w-20 bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-center"
                    />

                    <input
                      type="number"
                      step="0.01"
                      placeholder="Unit Cost"
                      value={item.unitCost}
                      onChange={(e) => handleItemChange(index, 'unitCost', e.target.value)}
                      className="w-28 bg-slate-950 border border-slate-800 rounded-lg p-2 text-white text-right"
                    />

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-baseline pt-2 border-t border-slate-800 font-bold text-sm">
                <span className="text-white">Total Order Cost:</span>
                <span className="text-emerald-400">Rs. {totalPurchaseCost.toFixed(2)}</span>
              </div>

              <div className="pt-3 border-t border-slate-800 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-800 text-slate-300 hover:bg-slate-900 font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl transition"
                >
                  Receive Order & Add Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchasesPage;
