import React, { useState, useEffect } from 'react';
import api from '../services/api';
import GlassCard from '../components/GlassCard';
import { Plus, Trash2, Target, PiggyBank } from 'lucide-react';

const SavingsGoals = () => {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [deadline, setDeadline] = useState('');

  // Deposit State
  const [depositGoalId, setDepositGoalId] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/goals');
      setGoals(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!name.trim() || !targetAmount || parseFloat(targetAmount) <= 0) {
      setError('Please specify a valid goal name and positive target.');
      return;
    }
    setError('');
    setSuccess('');

    try {
      await api.post('/api/goals', {
        name,
        targetAmount: parseFloat(targetAmount),
        currentAmount: currentAmount ? parseFloat(currentAmount) : 0,
        deadline: deadline || null
      });
      setName('');
      setTargetAmount('');
      setCurrentAmount('');
      setDeadline('');
      setSuccess('Savings goal established successfully.');
      fetchGoals();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create goal.');
    }
  };

  const handleDepositSubmit = async (e, id) => {
    e.preventDefault();
    if (!depositAmount || parseFloat(depositAmount) <= 0) return;
    try {
      await api.post(`/api/goals/${id}/funds`, { amount: parseFloat(depositAmount) });
      setDepositGoalId(null);
      setDepositAmount('');
      fetchGoals();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this savings goal?')) return;
    try {
      await api.delete(`/api/goals/${id}`);
      fetchGoals();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 space-y-8 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-5rem)]">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Savings Space</h1>
        <p className="text-sm text-text-muted mt-1">Formulate target milestones and invest funds sequentially.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Goal Form */}
        <GlassCard className="h-fit">
          <h3 className="text-base font-bold mb-4 flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            <span>Establish Goal</span>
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

          <form onSubmit={handleCreateGoal} className="space-y-4">
            <div>
              <label htmlFor="goalName" className="text-xs font-semibold text-text-muted mb-2 block">Goal Name</label>
              <input
                id="goalName"
                type="text"
                placeholder="e.g. Tesla Model 3 Fund"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="targetAmt" className="text-xs font-semibold text-text-muted mb-2 block">Target ($)</label>
                <input
                  id="targetAmt"
                  type="number"
                  placeholder="Target"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
                  required
                />
              </div>
              <div>
                <label htmlFor="currentAmt" className="text-xs font-semibold text-text-muted mb-2 block">Initial ($)</label>
                <input
                  id="currentAmt"
                  type="number"
                  placeholder="Initial"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="deadline" className="text-xs font-semibold text-text-muted mb-2 block">Target Date</label>
              <input
                id="deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-2.5 rounded-xl transition-all shadow-lg glow-primary mt-2 text-sm"
            >
              Establish Target
            </button>
          </form>
        </GlassCard>

        {/* Goals List */}
        <div className="lg:col-span-2 space-y-4">
          <GlassCard className="h-full">
            <h3 className="text-base font-bold mb-6">Active Savings Milestones</h3>

            {loading ? (
              <div className="space-y-6 animate-pulse">
                {[1, 2].map(i => (
                  <div key={i} className="space-y-3">
                    <div className="flex justify-between h-4 bg-border rounded w-1/3"></div>
                    <div className="h-3 bg-border rounded w-full"></div>
                  </div>
                ))}
              </div>
            ) : goals.length === 0 ? (
              <div className="py-16 text-center text-text-muted text-sm">
                No savings goals established yet. Start your first milestone!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {goals.map((g) => {
                  const target = parseFloat(g.targetAmount);
                  const current = parseFloat(g.currentAmount || 0);
                  const remaining = Math.max(target - current, 0);
                  const percent = Math.min((current / target) * 100, 100);
                  const isAchieved = current >= target;

                  return (
                    <div
                      key={g.id}
                      className={`p-5 rounded-2xl border flex flex-col justify-between min-h-48 transition-all ${
                        isAchieved
                          ? 'bg-success bg-opacity-5 border-success border-opacity-20 glow-success'
                          : 'bg-white bg-opacity-5 border-border border-opacity-20'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{g.name}</span>
                          {isAchieved && (
                            <span className="text-[10px] bg-success bg-opacity-10 text-success px-2 py-0.5 rounded-full font-bold">
                              Achieved!
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleDelete(g.id)}
                          className="p-1.5 rounded-lg hover:bg-danger hover:bg-opacity-10 hover:text-danger text-text-muted transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="space-y-2 my-2">
                        <div className="flex justify-between text-xs text-text-muted">
                          <span>Balance: ${current.toFixed(0)}</span>
                          <span>Target: ${target.toFixed(0)}</span>
                        </div>
                        <div className="h-2 rounded-full bg-white bg-opacity-5 border border-border border-opacity-35 overflow-hidden">
                          <div
                            style={{ width: `${percent}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              isAchieved ? 'bg-success glow-success' : 'bg-secondary'
                            }`}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-text-muted">
                          <span>Progress: {percent.toFixed(0)}%</span>
                          {g.deadline && <span>Target Date: {g.deadline}</span>}
                        </div>
                      </div>

                      {/* Add Funds Form inline */}
                      {depositGoalId === g.id ? (
                        <form
                          onSubmit={(e) => handleDepositSubmit(e, g.id)}
                          className="flex gap-2 pt-2 border-t border-border border-opacity-10"
                        >
                          <input
                            type="number"
                            placeholder="Amount ($)"
                            value={depositAmount}
                            onChange={(e) => setDepositAmount(e.target.value)}
                            className="flex-1 bg-white bg-opacity-5 border border-border focus:border-primary rounded-lg px-2.5 py-1 text-xs text-text focus:outline-none"
                            required
                            autoFocus
                          />
                          <button
                            type="submit"
                            className="bg-success text-white px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-md"
                          >
                            Deposit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDepositGoalId(null)}
                            className="bg-white bg-opacity-5 border border-border text-text px-2 py-1 rounded-lg text-xs font-semibold"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div className="flex justify-between items-center pt-2 border-t border-border border-opacity-10">
                          <span className="text-[10px] text-text-muted">
                            {isAchieved ? 'Goal completed!' : `Remaining: $${remaining.toFixed(0)}`}
                          </span>
                          {!isAchieved && (
                            <button
                              onClick={() => setDepositGoalId(g.id)}
                              className="text-xs text-primary font-bold hover:underline flex items-center gap-1"
                            >
                              <PiggyBank className="h-3.5 w-3.5" />
                              <span>+ Add Funds</span>
                            </button>
                          )}
                        </div>
                      )}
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

export default SavingsGoals;
