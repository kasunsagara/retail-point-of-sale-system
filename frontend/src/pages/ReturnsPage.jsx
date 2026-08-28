import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { RotateCcw, Search, CheckCircle } from 'lucide-react';

const ReturnsPage = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [receiptSearch, setReceiptSearch] = useState('');
  const [foundSale, setFoundSale] = useState(null);
  const [returnItems, setReturnItems] = useState({});
  const [reason, setReason] = useState('');

  useEffect(() => {
    fetchReturns();
  }, []);

  const fetchReturns = async () => {
    setLoading(true);
    try {
      const res = await api.get('/returns');
      setReturns(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchReceipt = async (e) => {
    e.preventDefault();
    if (!receiptSearch) return;

    try {
      const res = await api.get(`/sales?search=${encodeURIComponent(receiptSearch.trim())}`);
      if (res.data.sales && res.data.sales.length > 0) {
        const sale = res.data.sales[0];
        setFoundSale(sale);
        const initialQty = {};
        sale.items.forEach((item) => {
          initialQty[item.product] = 0;
        });
        setReturnItems(initialQty);
      } else {
        alert('Receipt number not found');
      }
    } catch (err) {
      alert('Error searching receipt');
    }
  };

  const handleProcessReturn = async () => {
    const itemsToReturn = Object.keys(returnItems)
      .filter((prodId) => returnItems[prodId] > 0)
      .map((prodId) => ({
        product: prodId,
        quantity: Number(returnItems[prodId]),
      }));

    if (itemsToReturn.length === 0) {
      alert('Please select at least 1 item quantity to return');
      return;
    }

    try {
      await api.post('/returns', {
        saleId: foundSale._id,
        items: itemsToReturn,
        reason,
      });
      alert('Return processed & inventory stock restored successfully!');
      setFoundSale(null);
      setReceiptSearch('');
      setReason('');
      fetchReturns();
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing return');
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Process Return Form */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-amber-400" /> Process Product Return & Refund
        </h3>

        <form onSubmit={handleSearchReceipt} className="flex gap-3 max-w-md">
          <input
            type="text"
            required
            placeholder="Enter receipt number (e.g. INV-2026...)"
            value={receiptSearch}
            onChange={(e) => setReceiptSearch(e.target.value)}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
          />
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 rounded-xl">
            Search Receipt
          </button>
        </form>

        {foundSale && (
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
            <div className="flex justify-between font-bold text-white border-b border-slate-800 pb-2">
              <span>Receipt: {foundSale.receiptNumber}</span>
              <span>Date: {new Date(foundSale.createdAt).toLocaleDateString()}</span>
            </div>

            <div className="space-y-2">
              <span className="font-semibold text-slate-300">Select Items & Quantities to Return:</span>
              {foundSale.items.map((item) => (
                <div key={item.product} className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <div>
                    <div className="font-bold text-white">{item.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Sold Qty: {item.quantity} | Price: Rs. {item.unitPrice}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Return Qty:</span>
                    <input
                      type="number"
                      min="0"
                      max={item.quantity}
                      value={returnItems[item.product] || 0}
                      onChange={(e) =>
                        setReturnItems({ ...returnItems, [item.product]: e.target.value })
                      }
                      className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-center font-bold text-white"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Reason for Return</label>
              <input
                type="text"
                placeholder="e.g. Defective item, Wrong size..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
              />
            </div>

            <button
              onClick={handleProcessReturn}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-xl transition"
            >
              Confirm Refund & Restore Stock
            </button>
          </div>
        )}
      </div>

      {/* Return History */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-800">
        <h3 className="font-bold text-sm text-white mb-4">Completed Sales Returns History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-semibold uppercase">
                <th className="py-3 px-4">Return #</th>
                <th className="py-3 px-4">Original Receipt</th>
                <th className="py-3 px-4 text-right">Refund Amount</th>
                <th className="py-3 px-4">Processed By</th>
                <th className="py-3 px-4">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-6 text-center text-slate-400">Loading...</td>
                </tr>
              ) : (
                returns.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">{r.returnNumber}</td>
                    <td className="py-3 px-4 text-indigo-300 font-mono">{r.sale?.receiptNumber}</td>
                    <td className="py-3 px-4 text-right font-bold text-rose-400">Rs. {r.refundAmount.toFixed(2)}</td>
                    <td className="py-3 px-4 text-slate-300">{r.processedBy?.name}</td>
                    <td className="py-3 px-4 text-slate-400">{r.reason || '-'}</td>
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

export default ReturnsPage;
