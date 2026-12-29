import React, { useState, useEffect } from 'react';
import api from '../services/api';
import GlassCard from '../components/GlassCard';
import { Download, Calendar, BarChart3, LineChart as LineIcon } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid
} from 'recharts';

const CHART_COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#10b981', '#ffb703', '#ef4444', '#64748b'];

const Reports = () => {
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('monthly'); // 'daily', 'weekly', 'monthly', 'yearly'
  
  // Date states
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  });

  const [transactions, setTransactions] = useState([]);
  const [categoryExpenses, setCategoryExpenses] = useState({});
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });

  useEffect(() => {
    fetchReportData();
  }, [startDate, endDate]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [transRes, catRes] = await Promise.all([
        api.get(`/api/transactions?startDate=${startDate}&endDate=${endDate}`),
        api.get(`/api/transactions/categories?startDate=${startDate}&endDate=${endDate}`)
      ]);

      setTransactions(transRes.data);
      setCategoryExpenses(catRes.data);

      // Compute summaries
      let inc = 0;
      let exp = 0;
      transRes.data.forEach(t => {
        const amt = parseFloat(t.amount);
        if (t.type === 'INCOME') inc += amt;
        else exp += amt;
      });
      setSummary({ income: inc, expense: exp, balance: inc - exp });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTimeframeChange = (tf) => {
    setTimeframe(tf);
    const today = new Date();
    let start, end;

    if (tf === 'daily') {
      start = today.toISOString().split('T')[0];
      end = today.toISOString().split('T')[0];
    } else if (tf === 'weekly') {
      const first = today.getDate() - today.getDay();
      start = new Date(today.setDate(first)).toISOString().split('T')[0];
      end = new Date(today.setDate(first + 6)).toISOString().split('T')[0];
    } else if (tf === 'monthly') {
      start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
    } else if (tf === 'yearly') {
      start = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
      end = new Date(today.getFullYear(), 11, 31).toISOString().split('T')[0];
    }

    setStartDate(start);
    setEndDate(end);
  };

  const triggerExport = async (format) => {
    try {
      const res = await api.get(`/api/reports/${format}`, {
        params: { startDate, endDate },
        responseType: 'blob'
      });
      const fileType = format === 'pdf' ? 'application/pdf' : 'text/csv';
      const blob = new Blob([res.data], { type: fileType });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `financial_report_${startDate}_to_${endDate}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
    }
  };

  // Compile Category breakdown for visual charts
  const pieData = Object.entries(categoryExpenses).map(([name, value]) => ({
    name,
    value: parseFloat(value)
  })).filter(item => item.value > 0);

  // Group transactions by date for linear charts
  const chartTimelineData = [];
  const dateMap = {};
  transactions.forEach(t => {
    const dateStr = t.date;
    if (!dateMap[dateStr]) {
      dateMap[dateStr] = { date: dateStr, Income: 0, Expense: 0 };
    }
    const amt = parseFloat(t.amount);
    if (t.type === 'INCOME') {
      dateMap[dateStr].Income += amt;
    } else {
      dateMap[dateStr].Expense += amt;
    }
  });

  Object.keys(dateMap).sort().forEach(dateKey => {
    chartTimelineData.push(dateMap[dateKey]);
  });

  return (
    <div className="p-8 space-y-8 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Financial Reports</h1>
          <p className="text-sm text-text-muted mt-1">Audit aggregates, visual trends, and export spreadsheets.</p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => triggerExport('csv')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-xs font-bold transition-all"
          >
            <Download className="h-4 w-4 text-text-muted" />
            <span>CSV Spreadsheet</span>
          </button>
          <button
            onClick={() => triggerExport('pdf')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-lg glow-primary"
          >
            <Download className="h-4 w-4" />
            <span>PDF Document</span>
          </button>
        </div>
      </div>

      {/* Date Controls */}
      <GlassCard className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Preset selections */}
        <div className="flex gap-2 p-1 rounded-xl bg-white bg-opacity-5 border border-border max-w-sm">
          {['daily', 'weekly', 'monthly', 'yearly'].map((tf) => (
            <button
              key={tf}
              onClick={() => handleTimeframeChange(tf)}
              className={`flex-1 px-4 py-2 rounded-lg text-xs font-bold capitalize transition-all ${
                timeframe === tf ? 'bg-primary text-white shadow-md' : 'text-text-muted hover:text-text'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        {/* Custom date range input */}
        <div className="flex items-center gap-4 text-xs font-semibold text-text-muted">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span>From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setTimeframe('');
              }}
              className="bg-white bg-opacity-5 border border-border focus:border-primary rounded-lg px-2.5 py-1.5 text-text focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <span>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setTimeframe('');
              }}
              className="bg-white bg-opacity-5 border border-border focus:border-primary rounded-lg px-2.5 py-1.5 text-text focus:outline-none"
            />
          </div>
        </div>
      </GlassCard>

      {/* Stats summaries */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="text-center glow-success">
          <p className="text-xs font-semibold text-text-muted uppercase">Interval Income</p>
          <p className="text-3xl font-extrabold text-success mt-2">${summary.income.toFixed(2)}</p>
        </GlassCard>
        <GlassCard className="text-center glow-danger">
          <p className="text-xs font-semibold text-text-muted uppercase">Interval Expenses</p>
          <p className="text-3xl font-extrabold text-danger mt-2">${summary.expense.toFixed(2)}</p>
        </GlassCard>
        <GlassCard className="text-center glow-primary">
          <p className="text-xs font-semibold text-text-muted uppercase">Net Interval Balance</p>
          <p className={`text-3xl font-extrabold mt-2 ${summary.balance >= 0 ? 'text-primary' : 'text-danger'}`}>
            ${summary.balance.toFixed(2)}
          </p>
        </GlassCard>
      </div>

      {/* Visual Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline Line Chart */}
        <GlassCard className="lg:col-span-2 h-[380px] flex flex-col justify-between">
          <h3 className="text-base font-bold mb-4">Interval Cash Flow Trend</h3>
          {chartTimelineData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-text-muted text-xs">
              No transactions recorded in the selected date range.
            </div>
          ) : (
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartTimelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.1} />
                  <XAxis dataKey="date" stroke="var(--color-text-muted)" fontSize={10} tickLine={false} />
                  <YAxis stroke="var(--color-text-muted)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--color-bg)', borderColor: 'var(--color-border)', borderRadius: '12px' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                  <Line type="monotone" dataKey="Income" stroke="var(--color-success)" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Expense" stroke="var(--color-danger)" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        {/* Expenses Pie Chart */}
        <GlassCard className="h-[380px] flex flex-col justify-between">
          <h3 className="text-base font-bold mb-2">Category Break Down</h3>
          {pieData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-text-muted text-xs">
              No expense transactions logged in this timeframe.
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
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', bottom: 5 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

export default Reports;
