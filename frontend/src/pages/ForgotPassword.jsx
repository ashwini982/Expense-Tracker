import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Coins, Mail, Lock, CheckCircle2 } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1 = Request, 2 = Success & Reset, 3 = Completed
  const [simulatedLink, setSimulatedLink] = useState('');
  const [error, setError] = useState('');

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/auth/forgot-password', { email });
      setSimulatedLink(res.data.resetLink);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Email address not found.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/reset-password', { email, password });
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary rounded-full filter blur-[150px] opacity-25 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary rounded-full filter blur-[150px] opacity-20 animate-pulse" />

      {/* Forgot Password Card */}
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-border bg-slate-900 bg-opacity-40 shadow-2xl relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 rounded-2xl bg-primary bg-opacity-10 border border-primary border-opacity-30 mb-4 glow-primary">
            <Coins className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">Recovery System</h2>
          <p className="text-sm text-text-muted mt-1">Reset your portal credentials securely</p>
        </div>

        {error && (
          <div className="p-3 mb-6 rounded-xl bg-danger bg-opacity-10 border border-danger border-opacity-30 text-danger text-sm text-center font-medium">
            {error}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleRequestReset} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="email" className="text-xs font-semibold text-text-muted uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-text-muted">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mail@domain.com"
                  className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3.5 rounded-xl transition-all shadow-lg glow-primary disabled:opacity-50 mt-2"
            >
              {loading ? 'Sending Request...' : 'Generate Reset Link'}
            </button>
          </form>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-success bg-opacity-10 border border-success border-opacity-30 text-success text-xs leading-relaxed">
              <p className="font-bold flex items-center gap-1 mb-1">
                <CheckCircle2 className="h-4 w-4" /> Reset link generated:
              </p>
              <p className="break-all bg-black bg-opacity-30 p-2 rounded-lg font-mono text-text select-all cursor-pointer mt-1">
                {simulatedLink}
              </p>
              <p className="mt-2 text-text-muted">You can reset your password immediately below.</p>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="pass" className="text-xs font-semibold text-text-muted uppercase tracking-wider">New Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-text-muted">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    id="pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none transition-colors"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-success hover:bg-opacity-90 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg glow-success disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Set Password'}
              </button>
            </form>
          </div>
        )}

        {step === 3 && (
          <div className="text-center space-y-6">
            <div className="flex justify-center text-success">
              <CheckCircle2 className="h-16 w-16" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Password Reset Complete</h3>
              <p className="text-sm text-text-muted mt-2">Your credentials have been successfully updated. You may now log in.</p>
            </div>
            <Link
              to="/login"
              className="block w-full bg-primary hover:bg-primary-hover text-white font-bold py-3.5 rounded-xl transition-all shadow-lg glow-primary"
            >
              Back to Login
            </Link>
          </div>
        )}

        {step !== 3 && (
          <p className="text-center text-xs text-text-muted mt-8">
            Remembered password?{' '}
            <Link to="/login" className="text-primary hover:underline font-semibold">Sign in</Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
