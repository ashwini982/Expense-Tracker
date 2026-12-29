// Pure Vanilla JavaScript Application Controller for CopperFlow Web App
(function () {
  const INCOME_CATEGORIES = ['Salary', 'Investments', 'Freelance', 'Gifts', 'Others'];
  const EXPENSE_CATEGORIES = ['Food', 'Travel', 'Shopping', 'Bills', 'Medical', 'Education', 'Entertainment', 'Others'];
  const ALL_CATEGORIES = ['Salary', 'Investments', 'Freelance', 'Gifts', 'Food', 'Travel', 'Shopping', 'Bills', 'Medical', 'Education', 'Entertainment', 'Others'];

  const state = {
    user: ApiClient.getUser(),
    route: 'dashboard',
    authScreen: 'login',
    theme: localStorage.getItem('theme') || 'theme-dark',
    currency: localStorage.getItem('currency') || '$',
    settingsTab: 'profile',
    txFilters: { query: '', type: '', category: '', startDate: '', endDate: '' },
    txPage: 1,
    txPageSize: 50,
    budgetMonth: todayIso().substring(0, 7),
    reportTimeframe: 'monthly',
    reportStart: monthStartIso(),
    reportEnd: monthEndIso(),
    depositGoalId: null,
    forgotStep: 1,
    forgotEmail: '',
    forgotLink: '',
    lastChartsRenderer: null
  };

  // --- Helpers ---
  function todayIso() {
    return new Date().toISOString().split('T')[0];
  }

  function monthStartIso() {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  }

  function monthEndIso() {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  }

  function monthRange(ym) {
    const [y, m] = ym.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    return {
      start: `${ym}-01`,
      end: `${ym}-${String(lastDay).padStart(2, '0')}`
    };
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMoney(val, digits = 2) {
    const num = parseFloat(val) || 0;
    return `${state.currency}${num.toLocaleString(undefined, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    })}`;
  }

  function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function applyTheme(themeName) {
    state.theme = themeName;
    localStorage.setItem('theme', themeName);
    const root = document.documentElement;
    root.className = themeName;
    document.querySelectorAll('.theme-option').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === themeName);
    });
    if (typeof state.lastChartsRenderer === 'function') {
      requestAnimationFrame(state.lastChartsRenderer);
    }
  }

  // --- Initialization & Routing ---
  function init() {
    applyTheme(state.theme);
    bindGlobalEvents();
    window.addEventListener('copperflow:unauthorized', () => {
      state.user = null;
      state.authScreen = 'login';
      renderRoot();
    });
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('resize', () => {
      if (typeof state.lastChartsRenderer === 'function') {
        state.lastChartsRenderer();
      }
    });
    handleHashChange();
  }

  function handleHashChange() {
    const raw = (window.location.hash || '').replace(/^#/, '');
    const clean = raw.split('?')[0].toLowerCase();

    if (!ApiClient.getToken() || !state.user) {
      if (clean === 'register' || clean === 'forgot-password' || clean === 'login') {
        state.authScreen = clean;
      } else {
        state.authScreen = 'login';
      }
      renderRoot();
      return;
    }

    const validRoutes = ['dashboard', 'transactions', 'budgets', 'goals', 'reports', 'settings'];
    state.route = validRoutes.includes(clean) ? clean : 'dashboard';
    renderRoot();
  }

  function navigate(routeOrAuth) {
    window.location.hash = `#${routeOrAuth}`;
  }

  function bindGlobalEvents() {
    // Theme Dropdown
    const themeBtn = document.getElementById('theme-toggle-btn');
    const themeMenu = document.getElementById('theme-dropdown');
    themeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      themeMenu.classList.toggle('hidden');
    });
    document.addEventListener('click', () => themeMenu.classList.add('hidden'));
    themeMenu.querySelectorAll('.theme-option').forEach(btn => {
      btn.addEventListener('click', () => {
        applyTheme(btn.dataset.theme);
        themeMenu.classList.add('hidden');
      });
    });

    // Header Actions
    document.getElementById('header-add-tx-btn').addEventListener('click', () => openTransactionDrawer(null));
    document.getElementById('notif-btn').addEventListener('click', () => openNotificationsDrawer());
    document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
    document.getElementById('drawer-backdrop').addEventListener('click', closeDrawer);

    // Mobile Sidebar
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      sidebar.classList.add('open');
      overlay.classList.remove('hidden');
    });
    overlay.addEventListener('click', closeMobileSidebar);
    document.querySelectorAll('#sidebar-nav .nav-item').forEach(link => {
      link.addEventListener('click', closeMobileSidebar);
    });

    // Global Search
    const globalSearch = document.getElementById('global-search');
    globalSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        state.txFilters.query = globalSearch.value.trim();
        if (state.route !== 'transactions') {
          navigate('transactions');
        } else {
          loadTransactionsView();
        }
      }
    });
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.add('hidden');
  }

  function renderRoot() {
    const authView = document.getElementById('auth-view');
    const appView = document.getElementById('app-view');

    if (!ApiClient.getToken() || !state.user) {
      appView.classList.add('hidden');
      authView.classList.remove('hidden');
      renderAuthCard();
      return;
    }

    authView.classList.add('hidden');
    appView.classList.remove('hidden');
    renderUserChrome();
    updateNavHighlight();
    refreshUnreadDot();
    loadActiveRoute();
  }

  function updateNavHighlight() {
    document.querySelectorAll('#sidebar-nav .nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.route === state.route);
    });
  }

  function renderUserChrome() {
    const u = state.user;
    const initial = esc((u.username || 'U').charAt(0).toUpperCase());

    document.getElementById('sidebar-user').innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <div class="avatar-badge">${initial}</div>
        <div style="min-width:0;">
          <div style="font-size:0.85rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(u.username)}</div>
          <div class="text-muted" style="font-size:0.72rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(u.email)}</div>
        </div>
      </div>
      <button id="logout-btn" class="icon-btn" title="Sign out">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
      </button>
    `;

    document.getElementById('logout-btn').addEventListener('click', () => {
      ApiClient.clearSession();
      state.user = null;
      state.authScreen = 'login';
      navigate('login');
      renderRoot();
    });

    document.getElementById('header-user').innerHTML = `
      <div class="avatar-badge">${initial}</div>
      <div class="hide-sm">
        <div class="text-muted" style="font-size:0.7rem;font-weight:600;">Welcome back,</div>
        <div style="font-size:0.85rem;font-weight:700;">${esc(u.username)}</div>
      </div>
    `;
  }

  async function refreshUnreadDot() {
    try {
      const res = await ApiClient.get('/api/notifications/unread-count');
      const dot = document.getElementById('notif-dot');
      dot.classList.toggle('hidden', !(res && res.count > 0));
    } catch (_) {}
  }

  // --- Auth Screens ---
  function renderAuthCard() {
    const container = document.getElementById('auth-card-container');
    const logoSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/></svg>`;

    if (state.authScreen === 'register') {
      container.innerHTML = `
        <div class="auth-head">
          <div class="auth-logo-box glow-primary">${logoSvg}</div>
          <h2>Create your space</h2>
          <p>Pure Java, JDBC, MySQL &amp; HTML/CSS/JS Web App</p>
        </div>
        <div id="auth-error" class="alert-box alert-error hidden" style="margin-bottom:16px;"></div>
        <form id="register-form" class="form-stack">
          <div class="form-group">
            <label class="form-label" for="reg-username">Username</label>
            <input id="reg-username" class="form-input" type="text" placeholder="e.g. joshua" required minlength="3" />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-email">Email Address</label>
            <input id="reg-email" class="form-input" type="email" placeholder="mail@domain.com" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-password">Password</label>
            <input id="reg-password" class="form-input" type="password" placeholder="At least 6 characters" required minlength="6" />
          </div>
          <button id="reg-submit" type="submit" class="btn-primary btn-full glow-primary">Sign Up &amp; Open Dashboard</button>
        </form>
        <p class="text-muted text-center" style="font-size:0.8rem;margin-top:22px;">
          Already have an account? <button type="button" id="goto-login" class="link-btn">Sign in</button>
        </p>
      `;
      document.getElementById('goto-login').addEventListener('click', () => navigate('login'));
      document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('auth-error');
        const btn = document.getElementById('reg-submit');
        errBox.classList.add('hidden');
        btn.disabled = true;
        btn.textContent = 'Creating Account...';
        try {
          const data = await ApiClient.post('/api/auth/register', {
            username: document.getElementById('reg-username').value.trim(),
            email: document.getElementById('reg-email').value.trim(),
            password: document.getElementById('reg-password').value
          });
          state.user = ApiClient.setSession(data);
          showToast('Welcome to CopperFlow!');
          navigate('dashboard');
        } catch (err) {
          errBox.textContent = err.message;
          errBox.classList.remove('hidden');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Sign Up & Open Dashboard';
        }
      });
      return;
    }

    if (state.authScreen === 'forgot-password') {
      renderForgotPasswordCard(container, logoSvg);
      return;
    }

    // Login Screen
    container.innerHTML = `
      <div class="auth-head">
        <div class="auth-logo-box glow-primary">${logoSvg}</div>
        <h2>Access CopperFlow</h2>
        <p>Sign in to manage your expenses &amp; analytics</p>
      </div>
      <div id="auth-error" class="alert-box alert-error hidden" style="margin-bottom:16px;"></div>
      <form id="login-form" class="form-stack">
        <div class="form-group">
          <label class="form-label" for="login-username">Username</label>
          <input id="login-username" class="form-input" type="text" placeholder="Enter username" required />
        </div>
        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <label class="form-label" for="login-password">Password</label>
            <button type="button" id="goto-forgot" class="link-btn" style="font-size:0.75rem;">Forgot Password?</button>
          </div>
          <input id="login-password" class="form-input" type="password" placeholder="••••••••" required />
        </div>
        <button id="login-submit" type="submit" class="btn-primary btn-full glow-primary">Sign In</button>
        <button id="demo-fill-btn" type="button" class="btn-ghost btn-full">Use Demo Account (1,000 Records)</button>
      </form>
      <p class="text-muted text-center" style="font-size:0.8rem;margin-top:22px;">
        Don't have an account? <button type="button" id="goto-register" class="link-btn">Create account</button>
      </p>
    `;
    document.getElementById('demo-fill-btn').addEventListener('click', () => {
      document.getElementById('login-username').value = 'demo';
      document.getElementById('login-password').value = 'demo123';
      document.getElementById('login-form').requestSubmit();
    });
    document.getElementById('goto-register').addEventListener('click', () => navigate('register'));
    document.getElementById('goto-forgot').addEventListener('click', () => {
      state.forgotStep = 1;
      navigate('forgot-password');
    });
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const btn = document.getElementById('login-submit');
      errBox.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Authenticating...';
      try {
        const data = await ApiClient.post('/api/auth/login', {
          username: document.getElementById('login-username').value.trim(),
          password: document.getElementById('login-password').value
        });
        state.user = ApiClient.setSession(data);
        navigate('dashboard');
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Sign In';
      }
    });
  }

  function renderForgotPasswordCard(container, logoSvg) {
    let bodyHtml = '';
    if (state.forgotStep === 1) {
      bodyHtml = `
        <form id="forgot-req-form" class="form-stack">
          <div class="form-group">
            <label class="form-label" for="fp-email">Email Address</label>
            <input id="fp-email" class="form-input" type="email" placeholder="mail@domain.com" required />
          </div>
          <button type="submit" class="btn-primary btn-full">Verify Email &amp; Continue</button>
        </form>`;
    } else if (state.forgotStep === 2) {
      bodyHtml = `
        <div class="alert-box alert-success" style="margin-bottom:16px;">
          Verified account for <strong>${esc(state.forgotEmail)}</strong>. Set your new password below.
        </div>
        <form id="forgot-reset-form" class="form-stack">
          <div class="form-group">
            <label class="form-label" for="fp-pass">New Password</label>
            <input id="fp-pass" class="form-input" type="password" placeholder="At least 6 characters" minlength="6" required />
          </div>
          <button type="submit" class="btn-success btn-full">Set New Password</button>
        </form>`;
    } else {
      bodyHtml = `
        <div class="alert-box alert-success text-center" style="margin-bottom:18px;">
          Password updated successfully! You can now sign in with your new password.
        </div>
        <button type="button" id="fp-back-login" class="btn-primary btn-full">Back to Sign In</button>`;
    }

    container.innerHTML = `
      <div class="auth-head">
        <div class="auth-logo-box glow-primary">${logoSvg}</div>
        <h2>Recovery System</h2>
        <p>Reset your account credentials securely</p>
      </div>
      <div id="auth-error" class="alert-box alert-error hidden" style="margin-bottom:16px;"></div>
      ${bodyHtml}
      ${state.forgotStep !== 3 ? `<p class="text-muted text-center" style="font-size:0.8rem;margin-top:20px;">Remembered password? <button type="button" id="fp-login-link" class="link-btn">Sign in</button></p>` : ''}
    `;

    const backBtn = document.getElementById('fp-login-link') || document.getElementById('fp-back-login');
    if (backBtn) backBtn.addEventListener('click', () => navigate('login'));

    const reqForm = document.getElementById('forgot-req-form');
    if (reqForm) {
      reqForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('auth-error');
        errBox.classList.add('hidden');
        try {
          const email = document.getElementById('fp-email').value.trim();
          const res = await ApiClient.post('/api/auth/forgot-password', { email });
          state.forgotEmail = email;
          state.forgotLink = res.resetLink;
          state.forgotStep = 2;
          renderAuthCard();
        } catch (err) {
          errBox.textContent = err.message;
          errBox.classList.remove('hidden');
        }
      });
    }

    const resetForm = document.getElementById('forgot-reset-form');
    if (resetForm) {
      resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('auth-error');
        errBox.classList.add('hidden');
        try {
          await ApiClient.post('/api/auth/reset-password', {
            email: state.forgotEmail,
            password: document.getElementById('fp-pass').value
          });
          state.forgotStep = 3;
          renderAuthCard();
        } catch (err) {
          errBox.textContent = err.message;
          errBox.classList.remove('hidden');
        }
      });
    }
  }

  // --- Main Page Loader ---
  function loadActiveRoute() {
    state.lastChartsRenderer = null;
    switch (state.route) {
      case 'transactions': loadTransactionsView(); break;
      case 'budgets': loadBudgetsView(); break;
      case 'goals': loadGoalsView(); break;
      case 'reports': loadReportsView(); break;
      case 'settings': loadSettingsView(); break;
      default: loadDashboardView(); break;
    }
  }

  // --- 1. Dashboard View ---
  async function loadDashboardView() {
    const main = document.getElementById('main-content');
    main.innerHTML = `<div class="glass-card empty-state">Loading analytics workspace...</div>`;

    const activeMonth = todayIso().substring(0, 7);
    const activeRange = monthRange(activeMonth);
    try {
      const [summary, transactions, catExpenses, budgets, insights, curMonthCats] = await Promise.all([
        ApiClient.get('/api/transactions/summary'),
        ApiClient.get('/api/transactions'),
        ApiClient.get('/api/transactions/categories'),
        ApiClient.get('/api/budgets', { month: activeMonth }),
        ApiClient.get('/api/ai/insights'),
        ApiClient.get('/api/transactions/categories', { startDate: activeRange.start, endDate: activeRange.end })
      ]);

      const recent = transactions.slice(0, 5);
      const trend = summary.monthlyTrend || [];
      const monthLabel = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

      main.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Fintech Analytics Workspace</h1>
            <p class="page-sub">Real-time assets, MySQL ledger, and category budget alerts.</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="badge badge-primary">${esc(monthLabel)}</span>
            <button id="dash-add-btn" class="btn-primary btn-sm">+ Record Entry</button>
          </div>
        </div>

        <div class="grid-4">
          <div class="glass-card stat-card glow-success">
            <div>
              <div class="stat-label">Total Income</div>
              <div class="stat-value text-success">${fmtMoney(summary.totalIncome)}</div>
              <span class="stat-trend text-success">All-time inflow</span>
            </div>
            <div class="stat-icon text-success">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
            </div>
          </div>
          <div class="glass-card stat-card glow-danger">
            <div>
              <div class="stat-label">Total Expenses</div>
              <div class="stat-value text-danger">${fmtMoney(summary.totalExpenses)}</div>
              <span class="stat-trend text-danger">All-time outflow</span>
            </div>
            <div class="stat-icon text-danger">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>
            </div>
          </div>
          <div class="glass-card stat-card glow-primary">
            <div>
              <div class="stat-label">Remaining Balance</div>
              <div class="stat-value">${fmtMoney(summary.remainingBalance)}</div>
              <span class="stat-trend text-primary">Net liquidity</span>
            </div>
            <div class="stat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>
            </div>
          </div>
          <div class="glass-card stat-card glow-secondary">
            <div>
              <div class="stat-label">Monthly Savings</div>
              <div class="stat-value">${fmtMoney(summary.monthlySavings)}</div>
              <span class="stat-trend text-primary">${esc(summary.savingsRate)}% savings rate</span>
            </div>
            <div class="stat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/></svg>
            </div>
          </div>
        </div>

        <div class="grid-3">
          <div class="glass-card chart-card span-2">
            <h3 class="card-title">Cash Flow Comparison (Last 6 Months)</h3>
            <div class="chart-canvas-wrap"><canvas id="dash-bar-chart"></canvas></div>
          </div>
          <div class="glass-card chart-card">
            <h3 class="card-title">Category-wise Expenses</h3>
            <div class="chart-canvas-wrap"><canvas id="dash-pie-chart"></canvas></div>
          </div>
        </div>

        <div class="grid-3">
          <div class="glass-card chart-card span-2">
            <h3 class="card-title">Savings Trend Rate</h3>
            <div class="chart-canvas-wrap"><canvas id="dash-line-chart"></canvas></div>
          </div>
          <div class="glass-card glow-primary" style="display:flex;flex-direction:column;gap:12px;">
            <h3 class="card-title"><span>AI Spending Advisor</span></h3>
            <div style="display:flex;flex-direction:column;gap:10px;overflow-y:auto;max-height:260px;">
              ${insights.map(msg => `<div class="insight-item">${esc(msg)}</div>`).join('')}
            </div>
          </div>
        </div>

        <div class="grid-3">
          <div class="glass-card span-2">
            <div class="card-title">
              <span>Recent Ledger Transactions</span>
              <button id="dash-view-all-tx" class="link-btn" style="font-size:0.78rem;">View all &rarr;</button>
            </div>
            ${recent.length === 0
              ? `<div class="empty-state">No transactions recorded yet. Click "+ Record Entry" to add your first item.</div>`
              : `<div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Date</th><th>Category</th><th>Description</th><th class="text-right">Amount</th></tr></thead>
                    <tbody>
                      ${recent.map(tx => `
                        <tr>
                          <td class="text-muted">${esc(tx.date)}</td>
                          <td><strong>${esc(tx.category)}</strong></td>
                          <td class="text-muted">${esc(tx.description || '-')}</td>
                          <td class="text-right ${tx.type === 'INCOME' ? 'text-success' : 'text-danger'}" style="font-weight:700;">
                            ${tx.type === 'INCOME' ? '+' : '-'}${fmtMoney(tx.amount)}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>`
            }
          </div>

          <div class="glass-card">
            <div class="card-title">
              <span>Budget Progress (${esc(activeMonth)})</span>
              <button id="dash-manage-budgets" class="link-btn" style="font-size:0.78rem;">Manage</button>
            </div>
            ${budgets.length === 0
              ? `<div class="empty-state">No category budgets set for this month.</div>`
              : `<div style="display:flex;flex-direction:column;gap:14px;">
                  ${budgets.map(b => {
                    const spent = parseFloat(curMonthCats[b.category] || 0);
                    const limit = parseFloat(b.limitAmount);
                    const pct = Math.min((spent / limit) * 100, 100);
                    const isOver = spent > limit;
                    return `
                      <div>
                        <div style="display:flex;justify-content:space-between;font-size:0.78rem;font-weight:600;margin-bottom:6px;">
                          <span>${esc(b.category)}</span>
                          <span class="${isOver ? 'text-danger' : 'text-muted'}">${fmtMoney(spent, 0)} / ${fmtMoney(limit, 0)}</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill ${isOver ? 'danger' : ''}" style="width:${pct}%"></div>
                        </div>
                      </div>`;
                  }).join('')}
                </div>`
            }
          </div>
        </div>
      `;

      document.getElementById('dash-add-btn').addEventListener('click', () => openTransactionDrawer(null));
      document.getElementById('dash-view-all-tx').addEventListener('click', () => navigate('transactions'));
      document.getElementById('dash-manage-budgets').addEventListener('click', () => navigate('budgets'));

      state.lastChartsRenderer = () => {
        CopperCharts.renderBarChart('dash-bar-chart', trend, state.currency);
        CopperCharts.renderDonutChart('dash-pie-chart', catExpenses, state.currency);
        CopperCharts.renderLineChart(
          'dash-line-chart',
          trend.map(t => t.name),
          [{ label: 'Net Savings', values: trend.map(t => Number(t.savings) || 0), color: getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim() }],
          state.currency
        );
      };
      requestAnimationFrame(state.lastChartsRenderer);
    } catch (err) {
      main.innerHTML = `<div class="glass-card alert-box alert-error">Failed to load dashboard: ${esc(err.message)}</div>`;
    }
  }

  // --- 2. Transactions View ---
  async function loadTransactionsView() {
    const main = document.getElementById('main-content');
    const f = state.txFilters;

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Ledger Registry</h1>
          <p class="page-sub">Audit, filter, add, edit, or export MySQL transactions.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button id="tx-seed-btn" class="btn-ghost">+ Seed 1,000 Sample Records</button>
          <button id="tx-add-btn" class="btn-primary glow-primary">+ Record Entry</button>
        </div>
      </div>

      <div class="glass-card form-stack">
        <form id="tx-search-form" style="display:flex;gap:10px;flex-wrap:wrap;">
          <input id="tx-query-input" class="form-input" style="flex:1;min-width:220px;" type="text" placeholder="Search descriptions or categories..." value="${esc(f.query)}" />
          <button type="submit" class="btn-primary">Search</button>
          <button type="button" id="tx-clear-btn" class="btn-ghost">Clear</button>
        </form>
        <div class="grid-4">
          <div class="form-group">
            <label class="form-label">Type</label>
            <select id="tx-type-filter" class="form-select">
              <option value="">All Types</option>
              <option value="INCOME" ${f.type === 'INCOME' ? 'selected' : ''}>Income</option>
              <option value="EXPENSE" ${f.type === 'EXPENSE' ? 'selected' : ''}>Expense</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select id="tx-cat-filter" class="form-select">
              <option value="">All Categories</option>
              ${ALL_CATEGORIES.map(c => `<option value="${c}" ${f.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">From Date</label>
            <input id="tx-start-filter" class="form-input" type="date" value="${esc(f.startDate)}" />
          </div>
          <div class="form-group">
            <label class="form-label">To Date</label>
            <input id="tx-end-filter" class="form-input" type="date" value="${esc(f.endDate)}" />
          </div>
        </div>
      </div>

      <div class="glass-card">
        <div class="card-title">
          <span>Ledger Registry Items</span>
          <div style="display:flex;gap:8px;">
            <button id="tx-export-csv" class="btn-ghost btn-sm">CSV</button>
            <button id="tx-export-pdf" class="btn-ghost btn-sm">PDF</button>
          </div>
        </div>
        <div id="tx-table-container"><div class="empty-state">Loading transactions...</div></div>
      </div>
    `;

    document.getElementById('tx-add-btn').addEventListener('click', () => openTransactionDrawer(null));
    document.getElementById('tx-seed-btn').addEventListener('click', async () => {
      const btn = document.getElementById('tx-seed-btn');
      btn.disabled = true;
      btn.textContent = 'Seeding 1,000 records...';
      try {
        const res = await ApiClient.post('/api/transactions/seed', {});
        showToast(res.message || 'Seeded 1,000 sample records!');
        state.txPage = 1;
        refreshUnreadDot();
        fetchAndRenderTransactionsTable();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '+ Seed 1,000 Sample Records';
      }
    });
    document.getElementById('tx-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.txFilters.query = document.getElementById('tx-query-input').value.trim();
      state.txPage = 1;
      fetchAndRenderTransactionsTable();
    });
    document.getElementById('tx-clear-btn').addEventListener('click', () => {
      state.txFilters = { query: '', type: '', category: '', startDate: '', endDate: '' };
      state.txPage = 1;
      loadTransactionsView();
    });
    ['tx-type-filter', 'tx-cat-filter', 'tx-start-filter', 'tx-end-filter'].forEach(id => {
      document.getElementById(id).addEventListener('change', () => {
        state.txFilters.type = document.getElementById('tx-type-filter').value;
        state.txFilters.category = document.getElementById('tx-cat-filter').value;
        state.txFilters.startDate = document.getElementById('tx-start-filter').value;
        state.txFilters.endDate = document.getElementById('tx-end-filter').value;
        state.txPage = 1;
        fetchAndRenderTransactionsTable();
      });
    });

    document.getElementById('tx-export-csv').addEventListener('click', () => exportReport('csv', state.txFilters));
    document.getElementById('tx-export-pdf').addEventListener('click', () => exportReport('pdf', state.txFilters));

    fetchAndRenderTransactionsTable();
  }

  async function fetchAndRenderTransactionsTable() {
    const container = document.getElementById('tx-table-container');
    if (!container) return;
    try {
      const list = await ApiClient.get('/api/transactions', state.txFilters);
      if (list.length === 0) {
        container.innerHTML = `<div class="empty-state">No transaction records match the selected filters.</div>`;
        return;
      }
      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / state.txPageSize));
      if (state.txPage > totalPages) state.txPage = totalPages;
      const startIdx = (state.txPage - 1) * state.txPageSize;
      const pageItems = list.slice(startIdx, startIdx + state.txPageSize);

      container.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Date</th><th>Category</th><th>Description</th><th>Type</th><th class="text-right">Amount</th><th class="text-center">Actions</th></tr>
            </thead>
            <tbody>
              ${pageItems.map(tx => `
                <tr>
                  <td class="text-muted">${esc(tx.date)}</td>
                  <td><strong>${esc(tx.category)}</strong></td>
                  <td class="text-muted">${esc(tx.description || '-')}</td>
                  <td><span class="badge ${tx.type === 'INCOME' ? 'badge-income' : 'badge-expense'}">${esc(tx.type)}</span></td>
                  <td class="text-right ${tx.type === 'INCOME' ? 'text-success' : 'text-danger'}" style="font-weight:700;">
                    ${tx.type === 'INCOME' ? '+' : '-'}${fmtMoney(tx.amount)}
                  </td>
                  <td class="text-center">
                    <div style="display:inline-flex;gap:6px;">
                      <button class="btn-ghost btn-sm tx-edit-btn" data-id="${tx.id}">Edit</button>
                      <button class="btn-danger btn-sm tx-del-btn" data-id="${tx.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid var(--color-border);font-size:0.8rem;">
          <span class="text-muted">Showing ${startIdx + 1}-${Math.min(startIdx + pageItems.length, total)} of <strong>${total}</strong> records</span>
          <div style="display:flex;align-items:center;gap:8px;">
            <button id="tx-prev-page" class="btn-ghost btn-sm" ${state.txPage <= 1 ? 'disabled' : ''}>Previous</button>
            <span class="text-muted">Page ${state.txPage} / ${totalPages}</span>
            <button id="tx-next-page" class="btn-ghost btn-sm" ${state.txPage >= totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      `;

      document.getElementById('tx-prev-page').addEventListener('click', () => {
        if (state.txPage > 1) {
          state.txPage--;
          fetchAndRenderTransactionsTable();
        }
      });
      document.getElementById('tx-next-page').addEventListener('click', () => {
        if (state.txPage < totalPages) {
          state.txPage++;
          fetchAndRenderTransactionsTable();
        }
      });

      container.querySelectorAll('.tx-edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tx = list.find(item => String(item.id) === btn.dataset.id);
          if (tx) openTransactionDrawer(tx);
        });
      });

      container.querySelectorAll('.tx-del-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!window.confirm('Delete this ledger entry?')) return;
          try {
            await ApiClient.del(`/api/transactions/${btn.dataset.id}`);
            showToast('Transaction deleted');
            fetchAndRenderTransactionsTable();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="alert-box alert-error">${esc(err.message)}</div>`;
    }
  }

  // --- 3. Budgets View ---
  async function loadBudgetsView() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Category Budgets</h1>
          <p class="page-sub">Set monthly spending limits and monitor over-budget warnings.</p>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <label class="form-label" for="budget-month-picker">Month</label>
          <input id="budget-month-picker" class="form-input" style="width:auto;" type="month" value="${esc(state.budgetMonth)}" />
        </div>
      </div>

      <div class="grid-3">
        <div class="glass-card" style="height:fit-content;">
          <h3 class="card-title">Set Monthly Limit</h3>
          <div id="budget-msg" class="hidden" style="margin-bottom:12px;"></div>
          <form id="budget-form" class="form-stack">
            <div class="form-group">
              <label class="form-label" for="budget-cat">Category</label>
              <select id="budget-cat" class="form-select">
                ${EXPENSE_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="budget-limit">Monthly Limit (${esc(state.currency)})</label>
              <input id="budget-limit" class="form-input" type="number" step="0.01" min="1" placeholder="500.00" required />
            </div>
            <button type="submit" class="btn-primary btn-full glow-primary">Apply Budget Limit</button>
          </form>
        </div>

        <div class="glass-card span-2">
          <h3 class="card-title">Active Budgets (${esc(state.budgetMonth)})</h3>
          <div id="budgets-list"><div class="empty-state">Loading budgets...</div></div>
        </div>
      </div>
    `;

    document.getElementById('budget-month-picker').addEventListener('change', (e) => {
      state.budgetMonth = e.target.value;
      loadBudgetsView();
    });

    document.getElementById('budget-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const msgBox = document.getElementById('budget-msg');
      msgBox.className = 'hidden';
      try {
        await ApiClient.post('/api/budgets', {
          category: document.getElementById('budget-cat').value,
          limitAmount: parseFloat(document.getElementById('budget-limit').value),
          month: state.budgetMonth
        });
        document.getElementById('budget-limit').value = '';
        showToast('Budget limit saved');
        renderBudgetsGrid();
      } catch (err) {
        msgBox.className = 'alert-box alert-error';
        msgBox.textContent = err.message;
      }
    });

    renderBudgetsGrid();
  }

  async function renderBudgetsGrid() {
    const container = document.getElementById('budgets-list');
    if (!container) return;
    try {
      const m = state.budgetMonth;
      const range = monthRange(m);
      const [budgets, catExpenses] = await Promise.all([
        ApiClient.get('/api/budgets', { month: m }),
        ApiClient.get('/api/transactions/categories', { startDate: range.start, endDate: range.end })
      ]);

      if (budgets.length === 0) {
        container.innerHTML = `<div class="empty-state">No budget limits configured for ${esc(m)}.</div>`;
        return;
      }

      container.innerHTML = `
        <div class="grid-2">
          ${budgets.map(b => {
            const spent = parseFloat(catExpenses[b.category] || 0);
            const limit = parseFloat(b.limitAmount);
            const remaining = limit - spent;
            const pct = Math.min((spent / limit) * 100, 100);
            const isOver = spent > limit;
            return `
              <div class="sub-card ${isOver ? 'over' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <strong>${esc(b.category)}</strong>
                    ${isOver ? `<span class="badge badge-expense" style="margin-left:6px;">Exceeded</span>` : ''}
                  </div>
                  <button class="btn-danger btn-sm budget-del-btn" data-id="${b.id}">Delete</button>
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:6px;" class="text-muted">
                    <span>Spent: ${fmtMoney(spent)}</span>
                    <span>Limit: ${fmtMoney(limit)}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${isOver ? 'danger' : ''}" style="width:${pct}%"></div>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.78rem;font-weight:700;">
                  <span class="text-muted">Remaining</span>
                  <span class="${isOver ? 'text-danger' : 'text-success'}">${isOver ? '-' + fmtMoney(Math.abs(remaining)) : fmtMoney(remaining)}</span>
                </div>
              </div>`;
          }).join('')}
        </div>
      `;

      container.querySelectorAll('.budget-del-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!window.confirm('Delete this budget limit?')) return;
          await ApiClient.del(`/api/budgets/${btn.dataset.id}`);
          showToast('Budget deleted');
          renderBudgetsGrid();
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="alert-box alert-error">${esc(err.message)}</div>`;
    }
  }

  // --- 4. Savings Goals View ---
  async function loadGoalsView() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Savings Space</h1>
          <p class="page-sub">Establish savings milestones and deposit funds incrementally.</p>
        </div>
      </div>

      <div class="grid-3">
        <div class="glass-card" style="height:fit-content;">
          <h3 class="card-title">Establish Goal</h3>
          <form id="goal-form" class="form-stack">
            <div class="form-group">
              <label class="form-label" for="goal-name">Goal Name</label>
              <input id="goal-name" class="form-input" type="text" placeholder="e.g. Emergency Fund" required />
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="goal-target">Target (${esc(state.currency)})</label>
                <input id="goal-target" class="form-input" type="number" step="0.01" min="1" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="goal-current">Initial (${esc(state.currency)})</label>
                <input id="goal-current" class="form-input" type="number" step="0.01" min="0" value="0" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="goal-deadline">Target Date</label>
              <input id="goal-deadline" class="form-input" type="date" />
            </div>
            <button type="submit" class="btn-primary btn-full glow-primary">Establish Target</button>
          </form>
        </div>

        <div class="glass-card span-2">
          <h3 class="card-title">Active Savings Milestones</h3>
          <div id="goals-list"><div class="empty-state">Loading savings goals...</div></div>
        </div>
      </div>
    `;

    document.getElementById('goal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await ApiClient.post('/api/goals', {
          name: document.getElementById('goal-name').value.trim(),
          targetAmount: parseFloat(document.getElementById('goal-target').value),
          currentAmount: parseFloat(document.getElementById('goal-current').value || '0'),
          deadline: document.getElementById('goal-deadline').value || null
        });
        e.target.reset();
        showToast('Savings goal established');
        renderGoalsGrid();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    renderGoalsGrid();
  }

  async function renderGoalsGrid() {
    const container = document.getElementById('goals-list');
    if (!container) return;
    try {
      const goals = await ApiClient.get('/api/goals');
      if (goals.length === 0) {
        container.innerHTML = `<div class="empty-state">No savings goals yet. Create your first milestone!</div>`;
        return;
      }

      container.innerHTML = `
        <div class="grid-2">
          ${goals.map(g => {
            const target = parseFloat(g.targetAmount);
            const current = parseFloat(g.currentAmount || 0);
            const remaining = Math.max(target - current, 0);
            const pct = Math.min((current / target) * 100, 100);
            const achieved = current >= target;
            const isDepositing = String(state.depositGoalId) === String(g.id);

            return `
              <div class="sub-card ${achieved ? 'achieved' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <strong>${esc(g.name)}</strong>
                    ${achieved ? `<span class="badge badge-income" style="margin-left:6px;">Achieved!</span>` : ''}
                  </div>
                  <button class="btn-danger btn-sm goal-del-btn" data-id="${g.id}">Delete</button>
                </div>

                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:6px;" class="text-muted">
                    <span>Saved: ${fmtMoney(current, 0)}</span>
                    <span>Target: ${fmtMoney(target, 0)}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${achieved ? 'success' : 'secondary'}" style="width:${pct}%"></div>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-size:0.72rem;margin-top:6px;" class="text-muted">
                    <span>Progress: ${pct.toFixed(0)}%</span>
                    <span>${g.deadline ? 'Due: ' + esc(g.deadline) : ''}</span>
                  </div>
                </div>

                ${isDepositing ? `
                  <form class="goal-deposit-form" data-id="${g.id}" style="display:flex;gap:6px;">
                    <input class="form-input" style="padding:7px 10px;font-size:0.8rem;" type="number" step="0.01" min="0.01" placeholder="Amount" required />
                    <button type="submit" class="btn-success btn-sm">Add</button>
                    <button type="button" class="btn-ghost btn-sm cancel-deposit-btn">Cancel</button>
                  </form>
                ` : `
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;">
                    <span class="text-muted">${achieved ? 'Goal completed!' : 'Remaining: ' + fmtMoney(remaining, 0)}</span>
                    ${!achieved ? `<button class="link-btn open-deposit-btn" data-id="${g.id}">+ Add Funds</button>` : ''}
                  </div>
                `}
              </div>`;
          }).join('')}
        </div>
      `;

      container.querySelectorAll('.goal-del-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!window.confirm('Delete this savings goal?')) return;
          await ApiClient.del(`/api/goals/${btn.dataset.id}`);
          showToast('Savings goal deleted');
          renderGoalsGrid();
        });
      });

      container.querySelectorAll('.open-deposit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          state.depositGoalId = btn.dataset.id;
          renderGoalsGrid();
        });
      });

      container.querySelectorAll('.cancel-deposit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          state.depositGoalId = null;
          renderGoalsGrid();
        });
      });

      container.querySelectorAll('.goal-deposit-form').forEach(form => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const amt = parseFloat(form.querySelector('input').value);
          try {
            await ApiClient.post(`/api/goals/${form.dataset.id}/funds`, { amount: amt });
            state.depositGoalId = null;
            showToast('Funds deposited to goal!');
            renderGoalsGrid();
            refreshUnreadDot();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="alert-box alert-error">${esc(err.message)}</div>`;
    }
  }

  // --- 5. Reports View ---
  async function loadReportsView() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Financial Reports</h1>
          <p class="page-sub">Audit date intervals, trends, and download CSV or PDF documents.</p>
        </div>
        <div style="display:flex;gap:10px;">
          <button id="rep-csv-btn" class="btn-ghost btn-sm">CSV Spreadsheet</button>
          <button id="rep-pdf-btn" class="btn-primary btn-sm glow-primary">PDF Document</button>
        </div>
      </div>

      <div class="glass-card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">
        <div class="segment-tabs">
          ${['daily', 'weekly', 'monthly', 'yearly'].map(tf => `
            <button class="segment-btn ${state.reportTimeframe === tf ? 'active' : ''}" data-tf="${tf}">${tf}</button>
          `).join('')}
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;font-size:0.8rem;">
          <span>From:</span>
          <input id="rep-start" class="form-input" style="width:auto;padding:8px 10px;" type="date" value="${esc(state.reportStart)}" />
          <span>To:</span>
          <input id="rep-end" class="form-input" style="width:auto;padding:8px 10px;" type="date" value="${esc(state.reportEnd)}" />
        </div>
      </div>

      <div id="reports-body"><div class="glass-card empty-state">Generating report analytics...</div></div>
    `;

    main.querySelectorAll('.segment-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tf = btn.dataset.tf;
        state.reportTimeframe = tf;
        const now = new Date();
        if (tf === 'daily') {
          state.reportStart = todayIso();
          state.reportEnd = todayIso();
        } else if (tf === 'weekly') {
          const d1 = new Date(now);
          d1.setDate(now.getDate() - now.getDay());
          const d2 = new Date(d1);
          d2.setDate(d1.getDate() + 6);
          state.reportStart = d1.toISOString().split('T')[0];
          state.reportEnd = d2.toISOString().split('T')[0];
        } else if (tf === 'monthly') {
          state.reportStart = monthStartIso();
          state.reportEnd = monthEndIso();
        } else if (tf === 'yearly') {
          state.reportStart = `${now.getFullYear()}-01-01`;
          state.reportEnd = `${now.getFullYear()}-12-31`;
        }
        loadReportsView();
      });
    });

    document.getElementById('rep-start').addEventListener('change', (e) => {
      state.reportStart = e.target.value;
      state.reportTimeframe = '';
      loadReportsView();
    });
    document.getElementById('rep-end').addEventListener('change', (e) => {
      state.reportEnd = e.target.value;
      state.reportTimeframe = '';
      loadReportsView();
    });

    document.getElementById('rep-csv-btn').addEventListener('click', () => exportReport('csv', { startDate: state.reportStart, endDate: state.reportEnd }));
    document.getElementById('rep-pdf-btn').addEventListener('click', () => exportReport('pdf', { startDate: state.reportStart, endDate: state.reportEnd }));

    fetchAndRenderReportsBody();
  }

  async function fetchAndRenderReportsBody() {
    const body = document.getElementById('reports-body');
    if (!body) return;
    try {
      const params = { startDate: state.reportStart, endDate: state.reportEnd };
      const [transactions, catExpenses] = await Promise.all([
        ApiClient.get('/api/transactions', params),
        ApiClient.get('/api/transactions/categories', params)
      ]);

      let income = 0;
      let expense = 0;
      const dateMap = {};
      transactions.forEach(t => {
        const amt = parseFloat(t.amount) || 0;
        if (t.type === 'INCOME') income += amt;
        else expense += amt;

        if (!dateMap[t.date]) dateMap[t.date] = { income: 0, expense: 0 };
        if (t.type === 'INCOME') dateMap[t.date].income += amt;
        else dateMap[t.date].expense += amt;
      });
      const balance = income - expense;
      const sortedDates = Object.keys(dateMap).sort();

      body.innerHTML = `
        <div class="grid-3" style="margin-bottom:20px;">
          <div class="glass-card text-center glow-success">
            <div class="form-label">Interval Income</div>
            <div class="stat-value text-success">${fmtMoney(income)}</div>
          </div>
          <div class="glass-card text-center glow-danger">
            <div class="form-label">Interval Expenses</div>
            <div class="stat-value text-danger">${fmtMoney(expense)}</div>
          </div>
          <div class="glass-card text-center glow-primary">
            <div class="form-label">Net Interval Balance</div>
            <div class="stat-value ${balance >= 0 ? 'text-primary' : 'text-danger'}">${fmtMoney(balance)}</div>
          </div>
        </div>

        <div class="grid-3">
          <div class="glass-card chart-card span-2">
            <h3 class="card-title">Interval Cash Flow Trend</h3>
            <div class="chart-canvas-wrap"><canvas id="rep-line-chart"></canvas></div>
          </div>
          <div class="glass-card chart-card">
            <h3 class="card-title">Category Breakdown</h3>
            <div class="chart-canvas-wrap"><canvas id="rep-pie-chart"></canvas></div>
          </div>
        </div>
      `;

      state.lastChartsRenderer = () => {
        const styles = getComputedStyle(document.documentElement);
        CopperCharts.renderLineChart(
          'rep-line-chart',
          sortedDates,
          [
            { label: 'Income', values: sortedDates.map(d => dateMap[d].income), color: styles.getPropertyValue('--color-success').trim() },
            { label: 'Expense', values: sortedDates.map(d => dateMap[d].expense), color: styles.getPropertyValue('--color-danger').trim() }
          ],
          state.currency
        );
        CopperCharts.renderDonutChart('rep-pie-chart', catExpenses, state.currency);
      };
      requestAnimationFrame(state.lastChartsRenderer);
    } catch (err) {
      body.innerHTML = `<div class="alert-box alert-error">${esc(err.message)}</div>`;
    }
  }

  // --- 6. Settings View ---
  function loadSettingsView() {
    const main = document.getElementById('main-content');
    const u = state.user;
    const initial = esc((u.username || 'U').charAt(0).toUpperCase());

    let panelHtml = '';
    if (state.settingsTab === 'profile') {
      panelHtml = `
        <div class="glass-card">
          <h3 class="card-title">Profile Configuration</h3>
          <div style="display:flex;align-items:center;gap:14px;padding-bottom:18px;margin-bottom:18px;border-bottom:1px solid var(--color-border);">
            <div class="avatar-badge lg">${initial}</div>
            <div>
              <div style="font-weight:700;font-size:1rem;">${esc(u.username)}</div>
              <div class="text-muted" style="font-size:0.78rem;">Authenticated via Java HMAC-SHA256 Token</div>
            </div>
          </div>
          <div id="set-msg" class="hidden" style="margin-bottom:14px;"></div>
          <form id="profile-form" class="form-stack" style="max-width:480px;">
            <div class="form-group">
              <label class="form-label" for="set-email">Email Address</label>
              <input id="set-email" class="form-input" type="email" value="${esc(u.email)}" required />
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="set-pass">New Password</label>
                <input id="set-pass" class="form-input" type="password" placeholder="Optional" />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-confirm">Confirm Password</label>
                <input id="set-confirm" class="form-input" type="password" placeholder="Optional" />
              </div>
            </div>
            <div><button type="submit" class="btn-primary glow-primary">Save Configuration</button></div>
          </form>
        </div>`;
    } else if (state.settingsTab === 'preferences') {
      panelHtml = `
        <div class="glass-card">
          <h3 class="card-title">System Preferences</h3>
          <div class="form-stack" style="max-width:420px;">
            <div class="form-group">
              <label class="form-label" for="pref-currency">Display Currency Symbol</label>
              <select id="pref-currency" class="form-select">
                ${[
                  ['$', 'USD ($)'],
                  ['€', 'EUR (€)'],
                  ['£', 'GBP (£)'],
                  ['¥', 'JPY (¥)'],
                  ['₹', 'INR (₹)']
                ].map(([sym, lbl]) => `<option value="${sym}" ${state.currency === sym ? 'selected' : ''}>${lbl}</option>`).join('')}
              </select>
            </div>
            <div><button id="save-pref-btn" type="button" class="btn-primary glow-primary">Save Preferences</button></div>
          </div>
        </div>`;
    } else {
      panelHtml = `
        <div class="glass-card">
          <h3 class="card-title">Security &amp; Architecture</h3>
          <div class="form-stack">
            <div class="sub-card">
              <strong>Backend Stack</strong>
              <p class="text-muted" style="font-size:0.82rem;">Pure Java 17 HTTP Server + JDBC (PreparedStatement) + MySQL 5.7/8.0. Password hashing uses PBKDF2WithHmacSHA256 with random 16-byte salt.</p>
            </div>
            <div class="sub-card">
              <strong>Session Expiration</strong>
              <p class="text-muted" style="font-size:0.82rem;">Signed HMAC-SHA256 bearer tokens remain valid for 24 hours.</p>
            </div>
          </div>
        </div>`;
    }

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Portal Settings</h1>
          <p class="page-sub">Manage profile credentials, currency preferences, and security details.</p>
        </div>
      </div>
      <div class="grid-3">
        <div class="form-stack">
          <button class="nav-item ${state.settingsTab === 'profile' ? 'active' : ''}" data-tab="profile">Profile Settings</button>
          <button class="nav-item ${state.settingsTab === 'preferences' ? 'active' : ''}" data-tab="preferences">System Preferences</button>
          <button class="nav-item ${state.settingsTab === 'security' ? 'active' : ''}" data-tab="security">Security &amp; Access</button>
        </div>
        <div class="span-2">${panelHtml}</div>
      </div>
    `;

    main.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.settingsTab = btn.dataset.tab;
        loadSettingsView();
      });
    });

    const profileForm = document.getElementById('profile-form');
    if (profileForm) {
      profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msgBox = document.getElementById('set-msg');
        const pass = document.getElementById('set-pass').value;
        const confirm = document.getElementById('set-confirm').value;
        if (pass && pass !== confirm) {
          msgBox.className = 'alert-box alert-error';
          msgBox.textContent = 'Passwords do not match.';
          return;
        }
        try {
          const updated = await ApiClient.put('/api/auth/profile', {
            email: document.getElementById('set-email').value.trim(),
            password: pass || null,
            avatar: state.user.avatar
          });
          state.user = ApiClient.setSession(updated);
          renderUserChrome();
          msgBox.className = 'alert-box alert-success';
          msgBox.textContent = 'Profile updated successfully.';
          document.getElementById('set-pass').value = '';
          document.getElementById('set-confirm').value = '';
        } catch (err) {
          msgBox.className = 'alert-box alert-error';
          msgBox.textContent = err.message;
        }
      });
    }

    const savePrefBtn = document.getElementById('save-pref-btn');
    if (savePrefBtn) {
      savePrefBtn.addEventListener('click', () => {
        state.currency = document.getElementById('pref-currency').value;
        localStorage.setItem('currency', state.currency);
        showToast(`Currency updated to ${state.currency}`);
      });
    }
  }

  // --- Right Slide-Over Drawer (Add/Edit Transaction & Notifications) ---
  function openDrawer(title) {
    document.getElementById('drawer-title').textContent = title;
    document.getElementById('drawer-backdrop').classList.remove('hidden');
    document.getElementById('right-drawer').classList.remove('hidden');
  }

  function closeDrawer() {
    document.getElementById('drawer-backdrop').classList.add('hidden');
    document.getElementById('right-drawer').classList.add('hidden');
  }

  function openTransactionDrawer(tx) {
    const isEdit = Boolean(tx && tx.id);
    openDrawer(isEdit ? 'Edit Transaction' : 'Add Transaction');

    let selectedType = isEdit ? tx.type : 'EXPENSE';
    let selectedCat = isEdit ? tx.category : 'Food';
    const body = document.getElementById('drawer-body');

    function renderForm() {
      const cats = selectedType === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      if (!cats.includes(selectedCat)) selectedCat = cats[0];

      body.innerHTML = `
        <form id="drawer-tx-form" class="form-stack">
          <div id="drawer-tx-err" class="alert-box alert-error hidden"></div>
          <div class="form-group">
            <label class="form-label">Transaction Type</label>
            <div class="type-toggle">
              <button type="button" id="btn-type-expense" class="type-btn ${selectedType === 'EXPENSE' ? 'active-expense' : ''}">Expense</button>
              <button type="button" id="btn-type-income" class="type-btn ${selectedType === 'INCOME' ? 'active-income' : ''}">Income</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="d-amount">Amount (${esc(state.currency)})</label>
            <input id="d-amount" class="form-input" type="number" step="0.01" min="0.01" placeholder="0.00" value="${isEdit ? esc(tx.amount) : ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="d-category">Category</label>
            <select id="d-category" class="form-select">
              ${cats.map(c => `<option value="${c}" ${selectedCat === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="d-date">Date</label>
            <input id="d-date" class="form-input" type="date" value="${isEdit ? esc(tx.date) : todayIso()}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="d-desc">Description</label>
            <textarea id="d-desc" class="form-textarea" rows="3" placeholder="Note details...">${isEdit ? esc(tx.description || '') : ''}</textarea>
          </div>
          <button type="submit" class="btn-primary btn-full glow-primary">${isEdit ? 'Update Transaction' : 'Record Transaction'}</button>
        </form>
      `;

      document.getElementById('btn-type-expense').addEventListener('click', () => {
        selectedType = 'EXPENSE';
        selectedCat = 'Food';
        renderForm();
      });
      document.getElementById('btn-type-income').addEventListener('click', () => {
        selectedType = 'INCOME';
        selectedCat = 'Salary';
        renderForm();
      });
      document.getElementById('d-category').addEventListener('change', (e) => {
        selectedCat = e.target.value;
      });
      document.getElementById('drawer-tx-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('drawer-tx-err');
        errBox.classList.add('hidden');
        const payload = {
          amount: parseFloat(document.getElementById('d-amount').value),
          type: selectedType,
          category: document.getElementById('d-category').value,
          date: document.getElementById('d-date').value,
          description: document.getElementById('d-desc').value.trim()
        };
        try {
          if (isEdit) {
            await ApiClient.put(`/api/transactions/${tx.id}`, payload);
            showToast('Transaction updated');
          } else {
            await ApiClient.post('/api/transactions', payload);
            showToast('Transaction recorded');
          }
          closeDrawer();
          refreshUnreadDot();
          loadActiveRoute();
        } catch (err) {
          errBox.textContent = err.message;
          errBox.classList.remove('hidden');
        }
      });
    }

    renderForm();
  }

  async function openNotificationsDrawer() {
    openDrawer('Alerts & Notifications');
    const body = document.getElementById('drawer-body');
    body.innerHTML = `<div class="empty-state">Loading notifications...</div>`;
    try {
      const list = await ApiClient.get('/api/notifications');
      if (list.length === 0) {
        body.innerHTML = `<div class="empty-state">All caught up! No notifications yet.</div>`;
        return;
      }
      body.innerHTML = `
        <div style="display:flex;justify-content:flex-end;margin-bottom:12px;">
          <button id="mark-all-read-btn" class="link-btn" style="font-size:0.78rem;">Mark all as read</button>
        </div>
        <div class="form-stack">
          ${list.map(n => `
            <div class="sub-card" style="${n.readStatus ? 'opacity:0.7;' : 'border-color:var(--color-primary);'}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div>
                  <span class="badge ${n.type === 'BUDGET_EXCEEDED' ? 'badge-expense' : (n.type === 'SAVINGS_GOAL' ? 'badge-income' : 'badge-primary')}" style="margin-bottom:6px;">
                    ${esc(n.type)}
                  </span>
                  <div style="font-size:0.83rem;">${esc(n.message)}</div>
                  <div class="text-muted" style="font-size:0.7rem;margin-top:4px;">${n.createdAt ? esc(n.createdAt.replace('T', ' ')) : ''}</div>
                </div>
                ${!n.readStatus ? `<button class="btn-ghost btn-sm mark-read-btn" data-id="${n.id}">Read</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `;

      document.getElementById('mark-all-read-btn').addEventListener('click', async () => {
        await ApiClient.put('/api/notifications/read-all');
        refreshUnreadDot();
        openNotificationsDrawer();
      });
      body.querySelectorAll('.mark-read-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          await ApiClient.put(`/api/notifications/${btn.dataset.id}/read`);
          refreshUnreadDot();
          openNotificationsDrawer();
        });
      });
    } catch (err) {
      body.innerHTML = `<div class="alert-box alert-error">${esc(err.message)}</div>`;
    }
  }

  async function exportReport(format, params) {
    try {
      await ApiClient.downloadFile(`/api/reports/${format}`, params, `copperflow_report_${todayIso()}.${format}`);
      showToast(`${format.toUpperCase()} report downloaded`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
