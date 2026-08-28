import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { BarChart3, Download, Calendar } from 'lucide-react';

const ReportsPage = () => {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    try {
      let url = '/reports/sales';
      if (startDate && endDate) {
        url += `?startDate=${startDate}&endDate=${endDate}`;
      }
      const res = await api.get(url);
      setReportData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!reportData?.sales || reportData.sales.length === 0) {
      alert('No sales data to export');
      return;
    }

    const headers = ['Receipt No', 'Date', 'Cashier', 'Payment Method', 'Grand Total (Rs)'];
    const rows = reportData.sales.map(s => [
      s.receiptNumber,
      new Date(s.createdAt).toLocaleString(),
      s.cashier?.name || 'N/A',
      s.paymentMethod,
      s.grandTotal.toFixed(2)
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `sales_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Date Filter & Export Header */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>
          <span className="text-slate-500 text-xs">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
          />
          <button
            onClick={fetchReport}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2 px-4 rounded-xl shadow-lg"
          >
            Apply Filter
          </button>
        </div>

        <button
          onClick={handleExportCSV}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4" /> Export Report (CSV)
        </button>
      </div>

      {/* Report Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 font-semibold uppercase">Total Sales Count</span>
          <h3 className="text-2xl font-black text-white mt-1">{reportData?.totalSalesCount || 0}</h3>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 font-semibold uppercase">Total Revenue Collected</span>
          <h3 className="text-2xl font-black text-emerald-400 mt-1">
            Rs. {reportData?.totalRevenue?.toFixed(2) || '0.00'}
          </h3>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 font-semibold uppercase">Total Discounts Given</span>
          <h3 className="text-2xl font-black text-amber-400 mt-1">
            Rs. {reportData?.totalDiscount?.toFixed(2) || '0.00'}
          </h3>
        </div>
      </div>

      {/* Sales Breakdown Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-semibold uppercase">
                <th className="py-3 px-4">Receipt #</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Cashier</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-400">Loading reports...</td>
                </tr>
              ) : reportData?.sales?.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-500">No records for selected range.</td>
                </tr>
              ) : (
                reportData?.sales?.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-300">{s.receiptNumber}</td>
                    <td className="py-3 px-4 text-slate-400">{new Date(s.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 text-slate-300">{s.cashier?.name}</td>
                    <td className="py-3 px-4 font-medium text-slate-300">{s.paymentMethod}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-400">Rs. {s.grandTotal.toFixed(2)}</td>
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

export default ReportsPage;
