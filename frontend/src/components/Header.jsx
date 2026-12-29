import React, { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { Bell, Palette, Search } from 'lucide-react';
import api from '../services/api';

const themes = [
  { id: 'theme-light', name: 'Light Core', bg: 'bg-white border-slate-300' },
  { id: 'theme-dark', name: 'Dark Slate', bg: 'bg-slate-900 border-slate-700' },
  { id: 'theme-blue-professional', name: 'Blue Cyber', bg: 'bg-[#0b132b] border-[#00b4d8]' },
  { id: 'theme-purple-gradient', name: 'Neon Purple', bg: 'bg-[#120c1f] border-[#d946ef]' },
  { id: 'theme-emerald', name: 'Emerald Forest', bg: 'bg-[#03120e] border-[#10b981]' },
];

const Header = ({ onOpenNotifications, notificationRefreshTrigger }) => {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);

  useEffect(() => {
    fetchUnreadCount();
  }, [notificationRefreshTrigger]);

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/api/notifications/unread-count');
      setUnreadCount(res.data.count);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="h-20 border-b border-border bg-slate-900 bg-opacity-20 glass-panel flex items-center justify-between px-8 sticky top-0 z-20 w-[calc(100%-16rem)] ml-64">
      {/* Search Input */}
      <div className="relative w-72">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-text-muted">
          <Search className="h-4 w-4" />
        </span>
        <input
          type="text"
          placeholder="Search stats, transactions..."
          className="w-full bg-white bg-opacity-5 border border-border focus:border-primary rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none transition-colors"
        />
      </div>

      {/* Header Utilities */}
      <div className="flex items-center gap-4">
        {/* Theme Palette Switcher */}
        <div className="relative">
          <button
            onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
            className="p-2.5 rounded-xl bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-text-muted hover:text-text transition-all flex items-center gap-2"
            title="Change Layout Theme"
          >
            <Palette className="h-5 w-5" />
            <span className="text-xs font-semibold hidden md:inline">Themes</span>
          </button>

          {themeDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setThemeDropdownOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-slate-950 p-2 shadow-2xl z-20 flex flex-col gap-1 glass-card">
                <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider px-3 py-1">Select Theme</p>
                {themes.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTheme(t.id);
                      setThemeDropdownOpen(false);
                    }}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-left transition-all ${
                      theme === t.id
                        ? 'bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20'
                        : 'text-text hover:bg-white hover:bg-opacity-5 border border-transparent'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded-full border ${t.bg} shrink-0`} />
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Notifications Icon */}
        <button
          onClick={onOpenNotifications}
          className="p-2.5 rounded-xl bg-white bg-opacity-5 hover:bg-opacity-10 border border-border text-text-muted hover:text-text transition-all relative"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-danger glow-danger animate-pulse" />
          )}
        </button>

        {/* Separator */}
        <div className="h-6 w-px bg-border" />

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-3">
            <img
              src={`https://api.dicebear.com/7.x/pixel-art/svg?seed=${user.username}`}
              alt={user.username}
              className="h-10 w-10 rounded-xl border border-border bg-slate-800 p-0.5 object-cover"
            />
            <div className="hidden lg:block text-left">
              <p className="text-xs font-semibold text-text-muted">Welcome back,</p>
              <p className="text-sm font-bold text-text mt-0.5">{user.username}</p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
