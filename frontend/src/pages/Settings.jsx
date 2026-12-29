import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import GlassCard from '../components/GlassCard';
import { User, Bell, Shield, Settings as ConfigIcon } from 'lucide-react';

const Settings = () => {
  const { user, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile'); // 'profile', 'preferences', 'security'

  // Profile Fields
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Preference states
  const [currency, setCurrency] = useState('$');
  const [overspendAlerts, setOverspendAlerts] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (password && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await updateProfile(email, password || null, user.avatar);
      setPassword('');
      setConfirmPassword('');
      setSuccess('Profile configuration saved successfully.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-8 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-5rem)]">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Portal Settings</h1>
        <p className="text-sm text-text-muted mt-1">Manage profile configurations, currencies, and notifications.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left Side Tab Panel */}
        <div className="md:col-span-1 space-y-2">
          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'profile'
                ? 'bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 glow-primary'
                : 'text-text-muted hover:text-text hover:bg-white hover:bg-opacity-5'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Profile settings</span>
          </button>

          <button
            onClick={() => setActiveTab('preferences')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'preferences'
                ? 'bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 glow-primary'
                : 'text-text-muted hover:text-text hover:bg-white hover:bg-opacity-5'
            }`}
          >
            <ConfigIcon className="h-4 w-4" />
            <span>System Preferences</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'security'
                ? 'bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 glow-primary'
                : 'text-text-muted hover:text-text hover:bg-white hover:bg-opacity-5'
            }`}
          >
            <Shield className="h-4 w-4" />
            <span>Security & Access</span>
          </button>
        </div>

        {/* Right Side Settings Contents */}
        <div className="md:col-span-3">
          {activeTab === 'profile' && (
            <GlassCard>
              <h3 className="text-base font-bold mb-6 flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                <span>Profile Configuration</span>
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

              <form onSubmit={handleProfileSubmit} className="space-y-6 max-w-lg">
                {/* User avatar display */}
                <div className="flex items-center gap-4 pb-4 border-b border-border border-opacity-10">
                  {user && (
                    <img
                      src={`https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.username}`}
                      alt={user.username}
                      className="h-16 w-16 rounded-2xl border border-border bg-slate-800 p-1 object-cover"
                    />
                  )}
                  <div>
                    <p className="text-sm font-bold">{user?.username}</p>
                    <p className="text-xs text-text-muted mt-1">Avatar seed linked dynamically to username.</p>
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="text-xs font-semibold text-text-muted mb-2 block">Email Address</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pass" className="text-xs font-semibold text-text-muted mb-2 block">New Password</label>
                    <input
                      id="pass"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="confirmPass" className="text-xs font-semibold text-text-muted mb-2 block">Confirm Password</label>
                    <input
                      id="confirmPass"
                      type="password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-primary hover:bg-primary-hover text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg glow-primary text-sm disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Configuration'}
                </button>
              </form>
            </GlassCard>
          )}

          {activeTab === 'preferences' && (
            <GlassCard>
              <h3 className="text-base font-bold mb-6 flex items-center gap-2">
                <ConfigIcon className="h-5 w-5 text-primary" />
                <span>System Preferences</span>
              </h3>

              <div className="space-y-6 max-w-lg">
                {/* Currency preference selection */}
                <div>
                  <label htmlFor="currency" className="text-xs font-semibold text-text-muted mb-2 block">Default Currency Symbol</label>
                  <select
                    id="currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="bg-slate-800 border border-border focus:border-primary rounded-xl px-4 py-2.5 text-sm text-text focus:outline-none"
                  >
                    <option value="$">USD ($)</option>
                    <option value="€">EUR (€)</option>
                    <option value="£">GBP (£)</option>
                    <option value="¥">JPY (¥)</option>
                    <option value="₹">INR (₹)</option>
                  </select>
                </div>

                {/* Notifications settings */}
                <div className="space-y-4">
                  <label className="text-xs font-semibold text-text-muted block">System Notifications</label>
                  
                  <label className="flex items-center gap-3 cursor-pointer text-sm">
                    <input
                      type="checkbox"
                      checked={overspendAlerts}
                      onChange={(e) => setOverspendAlerts(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-0 h-4 w-4 bg-white bg-opacity-5"
                    />
                    <span>Budget Limit Exceed Warnings</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer text-sm">
                    <input
                      type="checkbox"
                      checked={weeklyDigest}
                      onChange={(e) => setWeeklyDigest(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-0 h-4 w-4 bg-white bg-opacity-5"
                    />
                    <span>Weekly Financial Summaries Digest</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => alert('Preferences saved!')}
                  className="bg-primary hover:bg-primary-hover text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg glow-primary text-sm mt-4"
                >
                  Save Preferences
                </button>
              </div>
            </GlassCard>
          )}

          {activeTab === 'security' && (
            <GlassCard>
              <h3 className="text-base font-bold mb-6 flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <span>Security & Permissions</span>
              </h3>

              <div className="space-y-6 text-sm text-text-muted max-w-lg">
                <div className="p-4 rounded-xl bg-white bg-opacity-5 border border-border border-opacity-35 leading-relaxed text-xs">
                  <p className="font-bold text-text mb-1">Two-Factor Authentication (2FA)</p>
                  <p>Strengthen portal access security by requesting a dynamic security token during credentials verification. (Feature coming soon)</p>
                </div>

                <div className="p-4 rounded-xl bg-white bg-opacity-5 border border-border border-opacity-35 leading-relaxed text-xs">
                  <p className="font-bold text-text mb-1">Token Expiration Limit</p>
                  <p>Session authentication keys expire automatically after 24 hours. A fresh sign-in is required to renew ledger permissions.</p>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
