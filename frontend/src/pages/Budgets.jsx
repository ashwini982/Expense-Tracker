import React, { useState, useEffect } from 'react';
import api from '../services/api';
import GlassCard from '../components/GlassCard';
import { Plus, Trash2, Landmark, AlertTriangle } from 'lucide-react';

const EXPENSE_CATEGORIES = ['Food', 'Travel', 'Shopping', 'Bills', 'Medical', 'Education', 'Entertainment', 'Others'];

const Budgets = () => {
  const [budgets, setBudgets] = useState([]);
  const [currentExpenses, setCurrentExpenses] = useState({});
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [category, setCategory] = useState('Food');
  const [limitAmount, setLimitAmount] = useState('');
  const [month, setMonth] = useState(new Date().toISOString().split('T')[0].substring(0, 7)); // 'YYYY-MM'
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchBudgets();
  }, [month]);

  const fetchBudgets = async () => {
    setLoading(true);
    try {
      const [yr, mo] = month.split('-').map(Number);
      const endDay = String(new Date(yr, mo, 0).getDate()).padStart(2, '0');
      const [budgetRes, catRes] = await Promise.all([
        api.get(`/api/budgets?month=${month}`),
        api.get(`/api/transactions/categories?startDate=${month}-01&endDate=${month}-${endDay}`)
      ]);
      setBudgets(budgetRes.data);
      setCurrentExpenses(catRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!limitAmount || parseFloat(limitAmount) <= 0) {
      setError('Please specify a positive budget limit.');
      return;
    }
    setError('');
    setSuccess('');

    try {
      await api.post('/api/budgets', {
        category,
        limitAmount: parseFloat(limitAmount),
        month
      });
      setLimitAmount('');
      setSuccess('Budget limit registered successfully.');
      fetchBudgets();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register budget limit.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this budget limit?')) return;
    try {
      await api.delete(`/api/budgets/${id}`);
      fetchBudgets();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 space-y-8 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-5rem)]">
      {/* Header and Month Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Category Budgets</h1>
          <p className="text-sm text-text-muted mt-1">Set monthly limits to keep track of category spending.</p>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="monthPicker" className="text-xs font-semibold text-text-muted uppercase tracking-wider">Month</label>
          <input
            id="monthPicker"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm focus:outline-none transition-colors"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Set Budget Form */}
        <GlassCard className="h-fit">
          <h3 className="text-base font-bold mb-4 flex items-center gap-2">
            <Landmark className="h-5 w-5 text-primary" />
            <span>Set Limit</span>
          </h3>

          {error && (
            <div className="p-3 mb-4 rounded-xl bg-danger bg-opacity-10 border border-danger border-opacity-30 text-danger text-xs font-medium">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 mb-4 rounded-xl bg-success bg-opacity-10 border border-success border-opacity-30 text-success text-xs font-medium">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="cat" className="text-xs font-semibold text-text-muted mb-2 block">Category</label>
              <select
                id="cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-800 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
              >
                {EXPENSE_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="limit" className="text-xs font-semibold text-text-muted mb-2 block">Monthly Limit ($)</label>
              <input
                id="limit"
                type="number"
                step="0.01"
                placeholder="Limit amount"
                value={limitAmount}
                onChange={(e) => setLimitAmount(e.target.value)}
                className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none focus:ring-0"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-2.5 rounded-xl transition-all shadow-lg glow-primary mt-2 text-sm"
            >
              Apply Budget Limit
            </button>
          </form>
        </GlassCard>

        {/* Budgets Progress Grid */}
        <div className="lg:col-span-2 space-y-4">
          <GlassCard className="h-full">
            <h3 className="text-base font-bold mb-6">Active Budgets</h3>

            {loading ? (
              <div className="space-y-6 animate-pulse">
                {[1, 2, 3].map(i => (
                  <div key={i} className="space-y-2">
                    <div className="flex justify-between h-4 bg-border rounded w-1/3"></div>
                    <div className="h-3 bg-border rounded w-full"></div>
                  </div>
                ))}
              </div>
            ) : budgets.length === 0 ? (
              <div className="py-16 text-center text-text-muted text-sm">
                No budget limits configured for the selected month.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {budgets.map((b) => {
                  const spent = parseFloat(currentExpenses[b.category] || 0);
                  const limit = parseFloat(b.limitAmount);
                  const remaining = limit - spent;
                  const percent = Math.min((spent / limit) * 100, 100);
                  const isOver = spent > limit;

                  return (
                    <div
                      key={b.id}
                      className={`p-5 rounded-2xl border flex flex-col justify-between h-40 transition-all ${
                        isOver
                          ? 'bg-danger bg-opacity-5 border-danger border-opacity-20 glow-danger'
                          : 'bg-white bg-opacity-5 border-border border-opacity-20'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{b.category}</span>
                          {isOver && (
                            <span className="p-1 rounded-md bg-danger bg-opacity-10 text-danger" title="Budget exceeded!">
                              <AlertTriangle className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleDelete(b.id)}
                          className="p-1.5 rounded-lg hover:bg-danger hover:bg-opacity-10 hover:text-danger text-text-muted transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="space-y-2 my-2">
                        <div className="flex justify-between text-xs text-text-muted font-medium">
                          <span>Spent: ${spent.toFixed(2)}</span>
                          <span>Limit: ${limit.toFixed(2)}</span>
                        </div>
                        <div className="h-2 rounded-full bg-white bg-opacity-5 border border-border border-opacity-35 overflow-hidden">
                          <div
                            style={{ width: `${percent}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              isOver ? 'bg-danger glow-danger' : 'bg-primary'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs font-semibold pt-1 border-t border-border border-opacity-10">
                        <span className="text-text-muted">Remaining:</span>
                        <span className={isOver ? 'text-danger font-bold' : remaining < limit * 0.15 ? 'text-warning font-bold' : 'text-success font-bold'}>
                          {isOver ? `-$${Math.abs(remaining).toFixed(2)}` : `$${remaining.toFixed(2)}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default Budgets;
