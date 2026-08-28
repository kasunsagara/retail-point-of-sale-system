import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Search, Eye, Printer, XCircle, RefreshCw, X } from 'lucide-react';

const SalesHistoryPage = () => {
  const { isAdmin } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchSales();
  }, [search, paymentMethod]);

  const fetchSales = async () => {
    setLoading(true);
    try {
      let url = `/sales?pageSize=30`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (paymentMethod) url += `&paymentMethod=${paymentMethod}`;

      const res = await api.get(url);
      setSales(res.data.sales);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewSale = async (id) => {
    try {
      const res = await api.get(`/sales/${id}`);
      setSelectedSale(res.data);
      setShowDetailModal(true);
    } catch (err) {
      alert('Failed to fetch sale details');
    }
  };

  const handleCancelSale = async (id) => {
    if (window.confirm('Are you sure you want to cancel this sale? Stock will be restored.')) {
      try {
        await api.post(`/sales/${id}/cancel`);
        alert('Sale cancelled successfully');
        setShowDetailModal(false);
        fetchSales();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to cancel sale');
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by receipt number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Payment Methods</option>
            <option value="Cash">Cash</option>
            <option value="Card">Card</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="QR / Digital">QR / Digital</option>
          </select>
        </div>
      </div>

      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-semibold uppercase">
                <th className="py-3 px-4">Receipt #</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Cashier</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">Loading sales history...</td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">No sale records found.</td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr key={sale._id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-300">{sale.receiptNumber}</td>
                    <td className="py-3 px-4 text-slate-400">{new Date(sale.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 text-slate-300">{sale.cashier?.name}</td>
                    <td className="py-3 px-4 text-slate-400">{sale.customer?.name || 'Walk-in'}</td>
                    <td className="py-3 px-4 font-medium text-slate-300">{sale.paymentMethod}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-400">
                      Rs. {sale.grandTotal.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sale.status === 'Completed'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50'
                            : 'bg-rose-950 text-rose-400 border border-rose-800/50'
                        }`}
                      >
                        {sale.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleViewSale(sale._id)}
                        className="p-1.5 rounded bg-slate-900 border border-slate-800 hover:border-indigo-500 text-indigo-400 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SALE DETAIL MODAL */}
      {showDetailModal && selectedSale && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="glass-panel w-full max-w-lg rounded-2xl p-6 border border-slate-800 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">Receipt #{selectedSale.receiptNumber}</h3>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 text-slate-400 bg-slate-900 p-3 rounded-xl border border-slate-800">
                <div>Cashier: <span className="text-white font-semibold">{selectedSale.cashier?.name}</span></div>
                <div>Payment: <span className="text-white font-semibold">{selectedSale.paymentMethod}</span></div>
                <div>Date: <span className="text-white font-semibold">{new Date(selectedSale.createdAt).toLocaleString()}</span></div>
                <div>Status: <span className="text-emerald-400 font-bold">{selectedSale.status}</span></div>
              </div>

              <div className="space-y-1">
                <div className="font-bold text-slate-300 mb-2">Purchased Items</div>
                {selectedSale.items?.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                    <div>
                      <div className="font-semibold text-white">{item.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {item.quantity} x Rs. {item.unitPrice}
                      </div>
                    </div>
                    <div className="font-bold text-emerald-400">Rs. {item.totalPrice.toFixed(2)}</div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1 text-right text-xs">
                <div>Subtotal: Rs. {selectedSale.subtotal.toFixed(2)}</div>
                {selectedSale.discount > 0 && <div>Discount: -Rs. {selectedSale.discount.toFixed(2)}</div>}
                <div className="font-bold text-sm text-emerald-400 pt-1">
                  Grand Total: Rs. {selectedSale.grandTotal.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex gap-2">
              {isAdmin() && selectedSale.status === 'Completed' && (
                <button
                  onClick={() => handleCancelSale(selectedSale._id)}
                  className="bg-rose-950 hover:bg-rose-900 text-rose-400 border border-rose-800 px-3 py-2 rounded-xl text-xs font-semibold transition"
                >
                  Cancel Sale
                </button>
              )}
              <button
                onClick={() => setShowDetailModal(false)}
                className="flex-1 bg-slate-900 hover:bg-slate-800 text-slate-300 py-2 rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesHistoryPage;
