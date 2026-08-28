import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Package,
  AlertTriangle,
  Receipt,
  Award,
  CreditCard,
  PlusCircle,
  RefreshCw
} from 'lucide-react';
import { Link } from 'react-router-dom';

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/dashboard');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-indigo-400 gap-2 font-medium">
        <RefreshCw className="w-6 h-6 animate-spin" /> Loading Dashboard Stats...
      </div>
    );
  }

  const currency = 'Rs.';

  return (
    <div className="space-y-6">
      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Total Sales */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Sales</p>
            <h3 className="text-2xl font-black text-white mt-1">
              {currency} {stats?.todayTotalSales?.toFixed(2) || '0.00'}
            </h3>
            <span className="text-[11px] text-emerald-400 font-medium">
              {stats?.todayTransactionCount || 0} Transactions today
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-950/80 border border-emerald-800/50 flex items-center justify-center text-emerald-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Today's Net Profit */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Net Profit</p>
            <h3 className="text-2xl font-black text-indigo-300 mt-1">
              {currency} {stats?.todayProfit?.toFixed(2) || '0.00'}
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">
              Gross: {currency} {stats?.todayGrossProfit?.toFixed(2)} - Exp: {currency} {stats?.todayExpenses}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-950/80 border border-indigo-800/50 flex items-center justify-center text-indigo-400">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Total Products & Inventory Value */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Inventory Value</p>
            <h3 className="text-2xl font-black text-white mt-1">
              {currency} {stats?.totalInventoryValue?.toFixed(2) || '0.00'}
            </h3>
            <span className="text-[11px] text-indigo-400 font-medium">
              {stats?.totalProducts || 0} Active Products
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-300">
            <Package className="w-6 h-6" />
          </div>
        </div>

        {/* Low Stock & Out of Stock Alerts */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Stock Alerts</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-amber-400">{stats?.lowStockCount || 0}</span>
              <span className="text-xs text-slate-400 font-medium">Low</span>
              <span className="text-2xl font-black text-rose-500 ml-2">{stats?.outOfStockCount || 0}</span>
              <span className="text-xs text-slate-400 font-medium">Out</span>
            </div>
            <span className="text-[11px] text-rose-400 font-medium">Requires Restock</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-950/80 border border-rose-800/50 flex items-center justify-center text-rose-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Middle Section: Recent Sales & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions (2 cols) */}
        <div className="lg:col-span-2 glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Receipt className="w-5 h-5 text-indigo-400" />
              Recent Transactions
            </h3>
            <Link to="/sales" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold">
              View All Sales
            </Link>
          </div>

          <div className="flex-1 overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 font-semibold">
                  <th className="pb-3 px-2">Receipt #</th>
                  <th className="pb-3 px-2">Cashier</th>
                  <th className="pb-3 px-2">Method</th>
                  <th className="pb-3 px-2 text-right">Total</th>
                  <th className="pb-3 px-2 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {stats?.recentTransactions?.map((sale) => (
                  <tr key={sale._id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-2 font-mono text-indigo-300 font-bold">{sale.receiptNumber}</td>
                    <td className="py-3 px-2 text-slate-300">{sale.cashier?.name}</td>
                    <td className="py-3 px-2">
                      <span className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-[10px] text-slate-300">
                        {sale.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-bold text-emerald-400">
                      {currency} {sale.grandTotal.toFixed(2)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-400">
                      {new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              Top Selling Products
            </h3>
          </div>

          <div className="space-y-3 mt-4">
            {stats?.topSellingProducts?.map((item, index) => (
              <div key={item._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-indigo-950 border border-indigo-700/50 flex items-center justify-center font-bold text-indigo-400 text-xs">
                    #{index + 1}
                  </span>
                  <div>
                    <h5 className="text-xs font-semibold text-white line-clamp-1">{item.name}</h5>
                    <span className="text-[10px] text-slate-400">{item.totalQuantity} Units Sold</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-400">{currency} {item.totalRevenue}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
