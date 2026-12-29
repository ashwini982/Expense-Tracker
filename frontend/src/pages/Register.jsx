import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Coins, Lock, Mail, User } from 'lucide-react';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await register(username, email, password);
      // Automatically log the user in so they go straight to the dashboard!
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary rounded-full filter blur-[150px] opacity-25 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary rounded-full filter blur-[150px] opacity-20 animate-pulse" />

      {/* Register Card */}
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-border bg-slate-900 bg-opacity-40 shadow-2xl relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 rounded-2xl bg-primary bg-opacity-10 border border-primary border-opacity-30 mb-4 glow-primary">
            <Coins className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">Create your space</h2>
          <p className="text-sm text-text-muted mt-1">Get started with our visual analytics core</p>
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
                placeholder="Username (e.g. joshua)"
                className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none transition-colors"
                required
              />
            </div>
          </div>

          {/* Email */}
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

          {/* Password */}
          <div className="space-y-2">
            <label htmlFor="password" className="text-xs font-semibold text-text-muted uppercase tracking-wider">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-text-muted">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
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
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <p className="text-center text-xs text-text-muted mt-8">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline font-semibold">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
