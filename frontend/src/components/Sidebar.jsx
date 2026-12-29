import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutGrid, ArrowLeftRight, Landmark, Target, BarChart3, Settings, LogOut, Coins } from 'lucide-react';

const navigation = [
  { name: 'Dashboard', to: '/', icon: LayoutGrid },
  { name: 'Transactions', to: '/transactions', icon: ArrowLeftRight },
  { name: 'Budgets', to: '/budgets', icon: Landmark },
  { name: 'Savings Space', to: '/goals', icon: Target },
  { name: 'Reports', to: '/reports', icon: BarChart3 },
  { name: 'Settings', to: '/settings', icon: Settings },
];

const Sidebar = () => {
  const { user, logout } = useAuth();

  return (
    <aside className="w-64 border-r border-border bg-slate-900 bg-opacity-40 glass-panel flex flex-col h-screen fixed left-0 top-0 z-30">
      {/* Brand Logo */}
      <div className="p-6 flex items-center gap-3 border-b border-border">
        <div className="p-2 rounded-xl bg-primary bg-opacity-10 border border-primary border-opacity-35 flex items-center justify-center glow-primary">
          <Coins className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-text via-primary to-secondary bg-clip-text text-transparent">
            CopperFlow
          </h1>
          <span className="text-[10px] text-text-muted font-bold tracking-wider uppercase block">Fintech Core</span>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-primary bg-opacity-10 border border-primary border-opacity-20 text-primary glow-primary'
                    : 'text-text-muted hover:text-text hover:bg-white hover:bg-opacity-5'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User Profile Block */}
      {user && (
        <div className="p-4 border-t border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 overflow-hidden">
            <img
              src={`https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.username}`}
              alt={user.username}
              className="h-10 w-10 rounded-xl bg-slate-800 border border-border p-0.5 object-cover"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-text truncate">{user.username}</p>
              <p className="text-xs text-text-muted truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg hover:bg-danger hover:bg-opacity-10 hover:text-danger text-text-muted transition-all shrink-0"
            title="Sign out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
