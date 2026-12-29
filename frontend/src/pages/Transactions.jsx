import React, { useState, useEffect } from 'react';
import api from '../services/api';
import GlassCard from '../components/GlassCard';
import RightDrawer from '../components/RightDrawer';
import LoadingSkeleton from '../components/LoadingSkeleton';
import {
  Plus, Edit2, Trash2, Download, Search, Filter,
  ArrowUpRight, ArrowDownLeft, Calendar
} from 'lucide-react';

const CATEGORIES = ['Salary', 'Investments', 'Freelance', 'Gifts', 'Food', 'Travel', 'Shopping', 'Bills', 'Medical', 'Education', 'Entertainment', 'Others'];

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter States
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Drawer & Pagination States
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerData, setDrawerData] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  useEffect(() => {
    fetchTransactions();
  }, [type, category, startDate, endDate]);

  const fetchTransactions = async (searchQuery = query) => {
    setLoading(true);
    try {
      const res = await api.get('/api/transactions', {
        params: {
          type: type || null,
          category: category || null,
          startDate: startDate || null,
          endDate: endDate || null,
          query: searchQuery || null
        }
      });
      setTransactions(res.data);
      setPage(1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTransactions(query);
  };

  const handleClearFilters = () => {
    setQuery('');
    setType('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    // Trigger fetch for cleared filters
    setTimeout(() => fetchTransactions(''), 50);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this ledger entry?')) return;
    try {
      await api.delete(`/api/transactions/${id}`);
      fetchTransactions();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditOpen = (tx) => {
    setDrawerData(tx);
    setDrawerOpen(true);
  };

  const handleAddOpen = () => {
    setDrawerData(null);
    setDrawerOpen(true);
  };

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      await api.post('/api/transactions/seed', {});
      await fetchTransactions();
    } catch (err) {
      console.error('Seeding error:', err);
    } finally {
      setSeeding(false);
    }
  };

  // Secure File Download via Axios Blob
  const handleExport = async (format) => {
    try {
      const res = await api.get(`/api/reports/${format}`, {
        params: {
          type: type || null,
          category: category || null,
          startDate: startDate || null,
          endDate: endDate || null,
          query: query || null
        },
        responseType: 'blob'
      });
      const fileType = format === 'pdf' ? 'application/pdf' : 'text/csv';
      const blob = new Blob([res.data], { type: fileType });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `ledger_report_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Report compilation error:', err);
    }
  };

  return (
    <div className="p-8 space-y-8 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-5rem)]">
      {/* Header and Add button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Ledger Registry</h1>
          <p className="text-sm text-text-muted mt-1">Audit, register, or download filtered transaction data.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <button
            onClick={handleSeedData}
            disabled={seeding}
            className="flex items-center justify-center gap-2 bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-text px-4 py-3 rounded-xl font-semibold text-sm transition-all disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>{seeding ? 'Seeding 1,000...' : 'Seed 1,000 Records'}</span>
          </button>
          <button
            onClick={handleAddOpen}
            className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-3 rounded-xl font-bold transition-all shadow-lg glow-primary"
          >
            <Plus className="h-5 w-5" />
            <span>Record Entry</span>
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <GlassCard className="space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col lg:flex-row gap-4">
          {/* Search text input */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-muted">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="Search by note descriptions or categories..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none transition-colors"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="bg-primary hover:bg-primary-hover text-white font-semibold px-6 py-3 rounded-xl text-sm transition-all"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              className="bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-text font-semibold px-4 py-3 rounded-xl text-sm transition-all"
            >
              Clear
            </button>
          </div>
        </form>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
          {/* Type filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-slate-800 border border-border focus:border-primary rounded-xl px-3 py-2.5 text-xs text-text focus:outline-none transition-colors"
            >
              <option value="">All Types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </select>
          </div>

          {/* Category filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-slate-800 border border-border focus:border-primary rounded-xl px-3 py-2.5 text-xs text-text focus:outline-none transition-colors"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          {/* Start Date */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-3 py-2 text-xs text-text focus:outline-none transition-colors"
            />
          </div>

          {/* End Date */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-3 py-2 text-xs text-text focus:outline-none transition-colors"
            />
          </div>
        </div>
      </GlassCard>

      {/* Main Ledger Table Card */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-base font-bold">Ledger Registry Items</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExport('csv')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-xs font-semibold text-text-muted hover:text-text transition-all"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
            <button
              onClick={() => handleExport('pdf')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-xs font-semibold text-text-muted hover:text-text transition-all"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton type="table" count={6} />
        ) : transactions.length === 0 ? (
          <div className="py-16 text-center text-text-muted text-sm">
            No transaction records match the specified filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border border-opacity-30 text-text-muted text-xs font-semibold">
                  <th className="pb-4">Date</th>
                  <th className="pb-4">Category</th>
                  <th className="pb-4">Description</th>
                  <th className="pb-4">Type</th>
                  <th className="pb-4 text-right">Amount</th>
                  <th className="pb-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border divide-opacity-20 text-xs">
                {transactions.slice((page - 1) * pageSize, page * pageSize).map((tx) => (
                  <tr key={tx.id} className="hover:bg-white hover:bg-opacity-5 transition-colors">
                    <td className="py-4 text-text-muted flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-text-muted opacity-60" />
                      <span>{tx.date}</span>
                    </td>
                    <td className="py-4 font-semibold">{tx.category}</td>
                    <td className="py-4 text-text-muted truncate max-w-[200px]" title={tx.description}>
                      {tx.description || '-'}
                    </td>
                    <td className="py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        tx.type === 'INCOME' ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
                      }`}>
                        {tx.type === 'INCOME' ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownLeft className="h-2.5 w-2.5" />}
                        <span>{tx.type}</span>
                      </span>
                    </td>
                    <td className={`py-4 text-right font-bold text-sm ${tx.type === 'INCOME' ? 'text-success' : 'text-danger'}`}>
                      {tx.type === 'INCOME' ? '+' : '-'}${parseFloat(tx.amount).toFixed(2)}
                    </td>
                    <td className="py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEditOpen(tx)}
                          className="p-2 rounded-lg bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-text-muted hover:text-text transition-colors"
                          title="Edit transaction"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="p-2 rounded-lg bg-danger bg-opacity-5 hover:bg-opacity-10 border border-danger border-opacity-10 text-danger transition-colors"
                          title="Delete transaction"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t border-border border-opacity-20 text-xs text-text-muted">
              <span>
                Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, transactions.length)} of{' '}
                <strong className="text-text">{transactions.length}</strong> records
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1.5 rounded-lg bg-white bg-opacity-5 border border-border disabled:opacity-40"
                >
                  Previous
                </button>
                <span>Page {page} / {Math.max(1, Math.ceil(transactions.length / pageSize))}</span>
                <button
                  onClick={() => setPage(p => Math.min(Math.ceil(transactions.length / pageSize), p + 1))}
                  disabled={page >= Math.ceil(transactions.length / pageSize)}
                  className="px-3 py-1.5 rounded-lg bg-white bg-opacity-5 border border-border disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Transaction Slide Panel Drawer */}
      <RightDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        drawerType="transaction"
        data={drawerData}
        onSuccess={fetchTransactions}
      />
    </div>
  );
};

export default Transactions;
