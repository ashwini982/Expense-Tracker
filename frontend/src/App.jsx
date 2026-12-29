import React, { useState } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import RightDrawer from './components/RightDrawer';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Budgets from './pages/Budgets';
import SavingsGoals from './pages/SavingsGoals';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';

const ProtectedLayout = ({ onOpenNotifications, notificationRefreshTrigger }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-text-muted">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
        <span>Verifying workspace session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-background text-text flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen">
        <Header
          onOpenNotifications={onOpenNotifications}
          notificationRefreshTrigger={notificationRefreshTrigger}
        />
        <main className="flex-1 bg-background bg-opacity-30">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

function App() {
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTrigger, setNotifTrigger] = useState(0);

  const triggerNotifRefresh = () => {
    setNotifTrigger(prev => prev + 1);
  };

  return (
    <>
      <Routes>
        {/* Public Credentials Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Protected Ledger Space */}
        <Route element={
          <ProtectedLayout
            onOpenNotifications={() => setNotifOpen(true)}
            notificationRefreshTrigger={notifTrigger}
          />
        }>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/goals" element={<SavingsGoals />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Catch-all Routing */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Global Slide Alerts Right Drawer */}
      <RightDrawer
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        drawerType="notifications"
        onSuccess={triggerNotifRefresh}
      />
    </>
  );
}

export default App;
