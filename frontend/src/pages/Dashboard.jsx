import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import StatCard from '../components/StatCard';
import GlassCard from '../components/GlassCard';
import LoadingSkeleton from '../components/LoadingSkeleton';
import api from '../services/api';
import {
  TrendingUp, TrendingDown, Wallet, PiggyBank,
  ArrowUpRight, ArrowDownLeft, BrainCircuit, AlertTriangle
} from 'lucide-react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, LineChart, Line, CartesianGrid
} from 'recharts';

const CHART_COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#10b981', '#ffb703', '#ef4444', '#64748b'];

const Dashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [categoryExpenses, setCategoryExpenses] = useState({});
  const [budgets, setBudgets] = useState([]);
  const [insights, setInsights] = useState([]);
  const [currentMonthExpenses, setCurrentMonthExpenses] = useState({});

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    const activeMonth = new Date().toISOString().split('T')[0].substring(0, 7); // 'YYYY-MM'
    const [yr, mo] = activeMonth.split('-').map(Number);
    const monthEndDay = String(new Date(yr, mo, 0).getDate()).padStart(2, '0');
    try {
      const [sumRes, transRes, catRes, budgetRes, aiRes, curExpensesRes] = await Promise.all([
        api.get('/api/transactions/summary'),
        api.get('/api/transactions?query='),
        api.get('/api/transactions/categories'),
        api.get(`/api/budgets?month=${activeMonth}`),
        api.get('/api/ai/insights'),
        api.get(`/api/transactions/categories?startDate=${activeMonth}-01&endDate=${activeMonth}-${monthEndDay}`)
      ]);

      setSummary(sumRes.data);
      setRecentTransactions(transRes.data.slice(0, 5)); // Last 5 transactions
      setCategoryExpenses(catRes.data);
      setBudgets(budgetRes.data);
      setInsights(aiRes.data);
      setCurrentMonthExpenses(curExpensesRes.data);
    } catch (err) {
      console.error('Error fetching dashboard statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 space-y-8 ml-64 w-[calc(100%-16rem)]">
        <LoadingSkeleton type="cards" count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <LoadingSkeleton type="chart" />
          </div>
          <div>
            <LoadingSkeleton type="table" count={5} />
          </div>
        </div>
      </div>
    );
  }

  // Formatting Data for Charts
  const pieData = Object.entries(categoryExpenses).map(([name, value]) => ({
    name,
    value: parseFloat(value)
  })).filter(item => item.value > 0);

  // Monthly Income vs Expense Bar Chart (from real MySQL JDBC trend)
  const monthlyComparisonData = (summary.monthlyTrend && summary.monthlyTrend.length > 0)
    ? summary.monthlyTrend.map(item => ({
        name: item.name,
        Income: parseFloat(item.income) || 0,
        Expense: parseFloat(item.expense) || 0,
        Savings: parseFloat(item.savings) || 0,
      }))
    : [
        { name: 'Current', Income: parseFloat(summary.totalIncome) || 0, Expense: parseFloat(summary.totalExpenses) || 0, Savings: parseFloat(summary.monthlySavings) || 0 }
      ];

  // Savings Trends Line Chart Data
  const savingsTrendData = monthlyComparisonData.map(item => ({
    name: item.name,
    Savings: item.Savings !== undefined ? item.Savings : (item.Income - item.Expense)
  }));

  return (
    <div className="p-8 space-y-8 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-5rem)]">
      {/* Welcome banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Fintech Analytics Workspace</h1>
          <p className="text-sm text-text-muted mt-1">Real-time assets, balance sheets, and category alerts.</p>
        </div>
        <div className="text-xs font-semibold px-4 py-2 bg-white bg-opacity-5 border border-border rounded-xl">
          Active Period: <span className="text-primary font-bold">{new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Income"
          value={`$${parseFloat(summary.totalIncome).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={TrendingUp}
          trend={{ type: 'up', value: '12.4%' }}
          glowClass="glow-success"
        />
        <StatCard
          title="Total Expenses"
          value={`$${parseFloat(summary.totalExpenses).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={TrendingDown}
          trend={{ type: 'down', value: '4.8%' }}
          glowClass="glow-danger"
        />
        <StatCard
          title="Remaining Balance"
          value={`$${parseFloat(summary.remainingBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={Wallet}
          glowClass="glow-primary"
        />
        <StatCard
          title="Monthly Savings"
          value={`$${parseFloat(summary.monthlySavings).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={PiggyBank}
          trend={{ type: 'up', value: `${summary.savingsRate}% rate` }}
          glowClass="glow-secondary"
        />
      </div>

      {/* Visual Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Income vs Expense Bar Chart */}
        <GlassCard className="lg:col-span-2 flex flex-col justify-between h-[360px]">
          <h3 className="text-base font-bold mb-4">Cash Flow Comparison (Monthly)</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyComparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)', borderRadius: '12px' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="Income" fill="var(--color-success)" radius={[4, 4, 0, 0]} opacity={0.8} />
                <Bar dataKey="Expense" fill="var(--color-danger)" radius={[4, 4, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Expenses Pie Chart */}
        <GlassCard className="flex flex-col justify-between h-[360px]">
          <h3 className="text-base font-bold mb-2">Category-wise Expenses</h3>
          {pieData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-text-muted text-xs">
              <p>No expense transactions recorded yet.</p>
            </div>
          ) : (
            <div className="flex-1 min-h-0 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)', borderRadius: '12px' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', bottom: 5 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Savings trend Line Chart */}
        <GlassCard className="lg:col-span-2 h-[340px] flex flex-col justify-between">
          <h3 className="text-base font-bold mb-4">Savings Trend Rate</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={savingsTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.1} />
                <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)', borderRadius: '12px' }} />
                <Line type="monotone" dataKey="Savings" stroke="var(--color-primary)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* AI spending Insights & Budget Warnings */}
        <div className="flex flex-col gap-6">
          {/* AI Insights Card */}
          <GlassCard className="flex-1 flex flex-col glow-primary border-primary border-opacity-10">
            <h3 className="text-base font-bold mb-4 flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-primary" />
              <span>AI Spending Advisor</span>
            </h3>
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {insights.map((insight, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-primary bg-opacity-5 border border-primary border-opacity-10 text-xs leading-relaxed text-text">
                  {insight}
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions Table */}
        <GlassCard className="lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold">Recent Ledger Transactions</h3>
            <span className="text-xs text-text-muted font-medium">Last 5 entries</span>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="py-12 text-center text-text-muted text-xs">
              No transactions recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border border-opacity-30 text-text-muted text-xs font-semibold">
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Description</th>
                    <th className="pb-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border divide-opacity-20 text-xs">
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-white hover:bg-opacity-5 transition-colors">
                      <td className="py-3 text-text-muted">{tx.date}</td>
                      <td className="py-3 font-semibold">{tx.category}</td>
                      <td className="py-3 text-text-muted truncate max-w-[180px]">{tx.description || '-'}</td>
                      <td className="py-3 text-right font-bold flex items-center justify-end gap-1.5">
                        <span className={`p-1 rounded-md ${tx.type === 'INCOME' ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`}>
                          {tx.type === 'INCOME' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownLeft className="h-3 w-3" />}
                        </span>
                        <span className={tx.type === 'INCOME' ? 'text-success' : 'text-danger'}>
                          {tx.type === 'INCOME' ? '+' : '-'}${parseFloat(tx.amount).toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        {/* Budget Progress Tracking */}
        <GlassCard className="flex flex-col justify-between">
          <h3 className="text-base font-bold mb-4">Budget Progress (Monthly)</h3>
          {budgets.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-text-muted text-xs">
              <AlertTriangle className="h-8 w-8 text-warning border-opacity-35 mb-2 opacity-50" />
              <p>No category budgets set for this month.</p>
            </div>
          ) : (
            <div className="flex-1 space-y-4 overflow-y-auto pr-1">
              {budgets.map((b) => {
                const spent = parseFloat(currentMonthExpenses[b.category] || 0);
                const limit = parseFloat(b.limitAmount);
                const percentage = Math.min((spent / limit) * 100, 100);
                const isOver = spent > limit;

                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{b.category}</span>
                      <span className={isOver ? 'text-danger font-bold' : 'text-text-muted'}>
                        ${spent.toFixed(0)} / ${limit.toFixed(0)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white bg-opacity-5 border border-border border-opacity-35 overflow-hidden">
                      <div
                        style={{ width: `${percentage}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          isOver ? 'bg-danger glow-danger' : 'bg-primary'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

export default Dashboard;
