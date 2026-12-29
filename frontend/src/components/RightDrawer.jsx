import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Bell } from 'lucide-react';
import api from '../services/api';

const INCOME_CATEGORIES = ['Salary', 'Investments', 'Freelance', 'Gifts', 'Others'];
const EXPENSE_CATEGORIES = ['Food', 'Travel', 'Shopping', 'Bills', 'Medical', 'Education', 'Entertainment', 'Others'];

const RightDrawer = ({ isOpen, onClose, drawerType, data, onSuccess }) => {
  // Transaction Form States
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('EXPENSE');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Notifications State
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);

  // Sync transaction data for editing
  useEffect(() => {
    if (drawerType === 'transaction' && data) {
      setAmount(data.amount || '');
      setType(data.type || 'EXPENSE');
      setCategory(data.category || 'Food');
      setDescription(data.description || '');
      setDate(data.date || new Date().toISOString().split('T')[0]);
    } else {
      resetForm();
    }
  }, [drawerType, data, isOpen]);

  // Fetch notifications when opened
  useEffect(() => {
    if (drawerType === 'notifications' && isOpen) {
      fetchNotifications();
    }
  }, [drawerType, isOpen]);

  const resetForm = () => {
    setAmount('');
    setType('EXPENSE');
    setCategory('Food');
    setDescription('');
    setDate(new Date().toISOString().split('T')[0]);
    setError('');
  };

  const fetchNotifications = async () => {
    setNotifLoading(true);
    try {
      const res = await api.get('/api/notifications');
      setNotifications(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setNotifLoading(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, readStatus: true } : n));
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/api/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, readStatus: true })));
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
    }
  };

  const handleTransactionSubmit = async (e) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount.');
      return;
    }
    setLoading(true);
    setError('');

    const transactionPayload = {
      amount: parseFloat(amount),
      type,
      category,
      description,
      date
    };

    try {
      if (data && data.id) {
        await api.put(`/api/transactions/${data.id}`, transactionPayload);
      } else {
        await api.post('/api/transactions', transactionPayload);
      }
      resetForm();
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save transaction.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40 backdrop-blur-sm"
          />

          {/* Slider Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[480px] bg-slate-900 border-l border-border glass-panel z-50 overflow-hidden flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                {drawerType === 'transaction' && (data ? 'Edit Transaction' : 'Add Transaction')}
                {drawerType === 'notifications' && 'Alerts & Notifications'}
              </h2>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {drawerType === 'transaction' && (
                <form onSubmit={handleTransactionSubmit} className="space-y-6">
                  {error && (
                    <div className="p-3 rounded-xl bg-danger bg-opacity-10 border border-danger border-opacity-30 text-danger text-sm">
                      {error}
                    </div>
                  )}

                  {/* Type Toggle */}
                  <div>
                    <label className="text-sm font-medium text-text-muted mb-2 block">Transaction Type</label>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white bg-opacity-5 border border-border">
                      <button
                        type="button"
                        onClick={() => {
                          setType('EXPENSE');
                          setCategory('Food');
                        }}
                        className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                          type === 'EXPENSE'
                            ? 'bg-danger text-white glow-danger'
                            : 'hover:bg-white hover:bg-opacity-5 text-text-muted'
                        }`}
                      >
                        Expense
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setType('INCOME');
                          setCategory('Salary');
                        }}
                        className={`py-2 rounded-lg text-sm font-semibold transition-all ${
                          type === 'INCOME'
                            ? 'bg-success text-white glow-success'
                            : 'hover:bg-white hover:bg-opacity-5 text-text-muted'
                        }`}
                      >
                        Income
                      </button>
                    </div>
                  </div>

                  {/* Amount */}
                  <div>
                    <label htmlFor="amount" className="text-sm font-medium text-text-muted mb-2 block">Amount ($)</label>
                    <input
                      id="amount"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-3 text-text focus:outline-none transition-colors"
                      required
                    />
                  </div>

                  {/* Category */}
                  <div>
                    <label htmlFor="category" className="text-sm font-medium text-text-muted mb-2 block">Category</label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-slate-800 border border-border focus:border-primary rounded-xl px-4 py-3 text-text focus:outline-none transition-colors"
                    >
                      {type === 'INCOME'
                        ? INCOME_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)
                        : EXPENSE_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)
                      }
                    </select>
                  </div>

                  {/* Date */}
                  <div>
                    <label htmlFor="date" className="text-sm font-medium text-text-muted mb-2 block">Date</label>
                    <input
                      id="date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-3 text-text focus:outline-none transition-colors"
                      required
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label htmlFor="desc" className="text-sm font-medium text-text-muted mb-2 block">Description</label>
                    <textarea
                      id="desc"
                      placeholder="Note details..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                      className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-3 text-text focus:outline-none transition-colors resize-none"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 rounded-xl transition-all shadow-lg glow-primary disabled:opacity-50 mt-4"
                  >
                    {loading ? 'Processing...' : (data ? 'Update Transaction' : 'Record Transaction')}
                  </button>
                </form>
              )}

              {drawerType === 'notifications' && (
                <div className="space-y-4">
                  {notifications.length > 0 && (
                    <div className="flex justify-end mb-2">
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs text-primary hover:underline font-semibold"
                      >
                        Mark all as read
                      </button>
                    </div>
                  )}

                  {notifLoading ? (
                    <div className="flex flex-col items-center justify-center h-48 text-text-muted">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
                      <p>Loading alerts...</p>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-text-muted">
                      <Bell className="h-12 w-12 border-opacity-35 mb-2 opacity-50" />
                      <p>All caught up! No notifications.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notifications.map((notif) => (
                        <div
                          key={notif.id}
                          className={`p-4 rounded-xl border flex gap-3 transition-all ${
                            notif.readStatus
                              ? 'bg-white bg-opacity-5 border-border border-opacity-30'
                              : 'bg-primary bg-opacity-5 border-primary border-opacity-30'
                          }`}
                        >
                          <div className={`p-2 rounded-lg shrink-0 flex items-center justify-center ${
                            notif.type === 'BUDGET_EXCEEDED' ? 'bg-danger bg-opacity-10 text-danger' :
                            notif.type === 'SAVINGS_GOAL' ? 'bg-success bg-opacity-10 text-success' : 'bg-primary bg-opacity-10 text-primary'
                          }`}>
                            <Bell className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm ${notif.readStatus ? 'text-text-muted' : 'text-text font-medium'}`}>
                              {notif.message}
                            </p>
                            <span className="text-[10px] text-text-muted mt-1 block">
                              {new Date(notif.createdAt).toLocaleString()}
                            </span>
                          </div>
                          {!notif.readStatus && (
                            <button
                              onClick={() => handleMarkRead(notif.id)}
                              className="p-1 rounded-md hover:bg-white hover:bg-opacity-10 text-success shrink-0"
                              title="Mark as read"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default RightDrawer;
