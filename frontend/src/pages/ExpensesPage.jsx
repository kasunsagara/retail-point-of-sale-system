import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { DollarSign, Trash2 } from 'lucide-react';

const ExpensesPage = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Electricity');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const res = await api.get('/expenses');
      setExpenses(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/expenses', { category, amount, description });
      setAmount('');
      setDescription('');
      fetchExpenses();
    } catch (err) {
      alert('Error recording expense');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete expense record?')) {
      try {
        await api.delete(`/expenses/${id}`);
        fetchExpenses();
      } catch (err) {
        alert('Error removing expense');
      }
    }
  };

  const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="glass-panel p-5 rounded-2xl border border-slate-800 h-fit">
        <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-rose-400" /> Record Shop Expense
        </h3>
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Expense Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
            >
              <option value="Electricity">Electricity</option>
              <option value="Transport">Transport</option>
              <option value="Rent">Rent</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Salaries">Salaries</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Amount (Rs.)</label>
            <input
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Description</label>
            <textarea
              rows="2"
              required
              placeholder="Reason / Details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
            ></textarea>
          </div>
          <button type="submit" className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 rounded-xl">
            Save Expense Record
          </button>
        </form>
      </div>

      <div className="md:col-span-2 glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-sm text-white">Expenses Log</h3>
            <span className="text-xs font-bold text-rose-400">Total Expenses: Rs. {totalExpense.toFixed(2)}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-semibold">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-slate-400">Loading...</td>
                  </tr>
                ) : (
                  expenses.map((e) => (
                    <tr key={e._id} className="hover:bg-slate-900/40">
                      <td className="py-3 px-4 text-slate-400">{new Date(e.date).toLocaleDateString()}</td>
                      <td className="py-3 px-4 font-semibold text-white">{e.category}</td>
                      <td className="py-3 px-4 text-slate-300">{e.description}</td>
                      <td className="py-3 px-4 text-right font-bold text-rose-400">Rs. {e.amount.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right">
                        <button onClick={() => handleDelete(e._id)} className="text-slate-400 hover:text-rose-400 p-1">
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
    </div>
  );
};

export default ExpensesPage;
