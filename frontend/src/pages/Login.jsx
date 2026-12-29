import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Coins, Lock, User } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary rounded-full filter blur-[150px] opacity-25 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary rounded-full filter blur-[150px] opacity-20 animate-pulse" />

      {/* Login Card */}
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-border bg-slate-900 bg-opacity-40 shadow-2xl relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 rounded-2xl bg-primary bg-opacity-10 border border-primary border-opacity-30 mb-4 glow-primary">
            <Coins className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">Access CopperFlow</h2>
          <p className="text-sm text-text-muted mt-1">Enter your credentials to manage your assets</p>
        </div>

        {error && (
          <div className="p-3 mb-6 rounded-xl bg-danger bg-opacity-10 border border-danger border-opacity-30 text-danger text-sm text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username */}
          <div className="space-y-2">
            <label htmlFor="username" className="text-xs font-semibold text-text-muted uppercase tracking-wider">Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-text-muted">
                <User className="h-4 w-4" />
              </span>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none transition-colors"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label htmlFor="password" className="text-xs font-semibold text-text-muted uppercase tracking-wider">Password</label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline font-semibold">Forgot Password?</Link>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-text-muted">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none transition-colors"
                required
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3.5 rounded-xl transition-all shadow-lg glow-primary disabled:opacity-50 mt-2"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              setUsername('demo');
              setPassword('demo123');
              setLoading(true);
              setError('');
              try {
                await login('demo', 'demo123');
                navigate('/');
              } catch (err) {
                setError(err.response?.data?.message || 'Demo login failed.');
              } finally {
                setLoading(false);
              }
            }}
            className="w-full bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-text font-semibold py-3 rounded-xl transition-all text-sm disabled:opacity-50"
          >
            Use Demo Account (1,000 Records)
          </button>
        </form>

        <p className="text-center text-xs text-text-muted mt-8">
          Don't have an account?{' '}
          <Link to="/register" className="text-primary hover:underline font-semibold">Create account</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
