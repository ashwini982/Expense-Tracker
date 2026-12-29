// Mock API Service - Simulates backend responses with realistic demo data
// This allows the app to run fully without a Spring Boot backend or MySQL

const MOCK_USER = {
  id: 1,
  username: 'john_doe',
  email: 'john@copperflow.io',
  avatar: 'john_doe',
  token: 'mock-jwt-token-2026'
};

const MOCK_TRANSACTIONS = [
  { id: 1, amount: 5500.00, type: 'INCOME', category: 'Salary', description: 'Monthly salary - July 2026', date: '2026-07-01', createdAt: '2026-07-01T09:00:00' },
  { id: 2, amount: 850.00, type: 'EXPENSE', category: 'Bills', description: 'Electricity & Internet bill', date: '2026-07-02', createdAt: '2026-07-02T11:00:00' },
  { id: 3, amount: 320.50, type: 'EXPENSE', category: 'Food', description: 'Grocery shopping - Reliance Fresh', date: '2026-07-03', createdAt: '2026-07-03T14:00:00' },
  { id: 4, amount: 1200.00, type: 'EXPENSE', category: 'Shopping', description: 'New laptop bag + accessories', date: '2026-07-04', createdAt: '2026-07-04T16:00:00' },
  { id: 5, amount: 750.00, type: 'INCOME', category: 'Freelance', description: 'React project - client payment', date: '2026-07-05', createdAt: '2026-07-05T10:00:00' },
  { id: 6, amount: 450.00, type: 'EXPENSE', category: 'Travel', description: 'Flight tickets - weekend trip', date: '2026-07-06', createdAt: '2026-07-06T08:00:00' },
  { id: 7, amount: 200.00, type: 'EXPENSE', category: 'Entertainment', description: 'Netflix, Spotify, Prime subscriptions', date: '2026-07-07', createdAt: '2026-07-07T20:00:00' },
  { id: 8, amount: 380.00, type: 'EXPENSE', category: 'Medical', description: 'Doctor consultation + medicines', date: '2026-07-08', createdAt: '2026-07-08T12:00:00' },
  { id: 9, amount: 300.00, type: 'INCOME', category: 'Investments', description: 'Mutual fund dividend received', date: '2026-07-09', createdAt: '2026-07-09T09:00:00' },
  { id: 10, amount: 560.00, type: 'EXPENSE', category: 'Education', description: 'Udemy + Coursera annual plan', date: '2026-07-10', createdAt: '2026-07-10T15:00:00' },
  { id: 11, amount: 180.00, type: 'EXPENSE', category: 'Food', description: 'Restaurant dinner with family', date: '2026-07-11', createdAt: '2026-07-11T19:00:00' },
  { id: 12, amount: 5500.00, type: 'INCOME', category: 'Salary', description: 'Monthly salary - June 2026', date: '2026-06-01', createdAt: '2026-06-01T09:00:00' },
  { id: 13, amount: 900.00, type: 'EXPENSE', category: 'Bills', description: 'Rent advance payment', date: '2026-06-03', createdAt: '2026-06-03T10:00:00' },
  { id: 14, amount: 250.00, type: 'EXPENSE', category: 'Food', description: 'Weekly groceries', date: '2026-06-10', createdAt: '2026-06-10T11:00:00' },
  { id: 15, amount: 600.00, type: 'INCOME', category: 'Freelance', description: 'Logo design project', date: '2026-06-15', createdAt: '2026-06-15T14:00:00' },
];

const MOCK_BUDGETS = [
  { id: 1, category: 'Food', limitAmount: 800.00, month: '2026-07', createdAt: '2026-07-01T00:00:00' },
  { id: 2, category: 'Shopping', limitAmount: 1000.00, month: '2026-07', createdAt: '2026-07-01T00:00:00' },
  { id: 3, category: 'Entertainment', limitAmount: 300.00, month: '2026-07', createdAt: '2026-07-01T00:00:00' },
  { id: 4, category: 'Travel', limitAmount: 400.00, month: '2026-07', createdAt: '2026-07-01T00:00:00' },
  { id: 5, category: 'Bills', limitAmount: 1500.00, month: '2026-07', createdAt: '2026-07-01T00:00:00' },
];

const MOCK_GOALS = [
  { id: 1, name: 'Emergency Fund', targetAmount: 50000.00, currentAmount: 32000.00, deadline: '2026-12-31', createdAt: '2026-01-01T00:00:00' },
  { id: 2, name: 'MacBook Pro M4', targetAmount: 180000.00, currentAmount: 75000.00, deadline: '2027-03-01', createdAt: '2026-03-01T00:00:00' },
  { id: 3, name: 'Goa Vacation Fund', targetAmount: 25000.00, currentAmount: 25000.00, deadline: '2026-08-01', createdAt: '2026-04-01T00:00:00' },
];

const MOCK_NOTIFICATIONS = [
  { id: 1, message: '⚠️ Alert! You have exceeded your monthly budget of $1000.00 for Shopping. Total spent: $1200.00', type: 'BUDGET_EXCEEDED', readStatus: false, createdAt: '2026-07-04T16:10:00' },
  { id: 2, message: '⚠️ Alert! You have exceeded your monthly budget of $400.00 for Travel. Total spent: $450.00', type: 'BUDGET_EXCEEDED', readStatus: false, createdAt: '2026-07-06T08:15:00' },
  { id: 3, message: '🎉 Congratulations! You have achieved your savings goal: Goa Vacation Fund ($25000.00)', type: 'SAVINGS_GOAL', readStatus: true, createdAt: '2026-07-01T09:00:00' },
  { id: 4, message: '💡 System: Your monthly financial report for June 2026 is ready to download.', type: 'SYSTEM', readStatus: true, createdAt: '2026-06-30T23:00:00' },
];

const MOCK_INSIGHTS = [
  '📈 Critical Trend: Your expenses consume 72% of your income. Standard guidelines suggest aiming for a 50/30/20 rule (50% needs, 30% wants, 20% savings).',
  '🛍️ Category Spotlight: Your biggest spending category is **Shopping** with a total of $1200.50. Reducing this by just 15% would add $180.08 to your monthly savings.',
  '🍽️ Dining Tip: Food expenses represent a notable portion of your budget. Meal prepping on weekends could reduce your restaurant orders by 30%.',
  '💡 Finance rule: Set aside 10% of your earnings into an automated emergency fund before allocating funds for shopping or hobbies.',
];

// Helper: simulate async delay
const delay = (ms = 200) => new Promise(res => setTimeout(res, ms));

// Local state for demo (so adds/edits/deletes actually work in-session)
let transactions = [...MOCK_TRANSACTIONS];
let budgets = [...MOCK_BUDGETS];
let goals = [...MOCK_GOALS];
let notifications = [...MOCK_NOTIFICATIONS];
let nextTransactionId = 20;
let nextBudgetId = 10;
let nextGoalId = 10;

const mockApi = {
  // ---- AUTH ----
  post: async (url, data) => {
    await delay();

    if (url === '/api/auth/login') {
      // Accept any credentials in demo mode
      return {
        data: {
          token: 'mock-jwt-demo-token',
          id: 1,
          username: data.username || 'demo_user',
          email: 'demo@copperflow.io',
          avatar: data.username || 'demo_user'
        }
      };
    }

    if (url === '/api/auth/register') {
      return {
        data: {
          id: 1,
          username: data.username,
          email: data.email,
          avatar: data.username
        }
      };
    }

    if (url === '/api/auth/forgot-password') {
      return {
        data: {
          message: 'Password reset link generated.',
          resetLink: `http://localhost:5173/reset-password?email=${data.email}&token=demo-reset-token`
        }
      };
    }

    if (url === '/api/auth/reset-password') {
      return { data: { message: 'Password reset successfully.' } };
    }

    // Transactions
    if (url === '/api/transactions') {
      const newTx = {
        id: nextTransactionId++,
        ...data,
        createdAt: new Date().toISOString()
      };
      transactions.unshift(newTx);
      return { data: newTx };
    }

    // Budgets
    if (url === '/api/budgets') {
      const existing = budgets.find(b => b.category === data.category && b.month === data.month);
      if (existing) {
        existing.limitAmount = data.limitAmount;
        return { data: existing };
      }
      const newBudget = { id: nextBudgetId++, ...data, createdAt: new Date().toISOString() };
      budgets.push(newBudget);
      return { data: newBudget };
    }

    // Goals
    if (url === '/api/goals') {
      const newGoal = { id: nextGoalId++, ...data, currentAmount: data.currentAmount || 0, createdAt: new Date().toISOString() };
      goals.push(newGoal);
      return { data: newGoal };
    }

    // Goal Funds
    if (url.startsWith('/api/goals/') && url.endsWith('/funds')) {
      const id = parseInt(url.split('/')[3]);
      const goal = goals.find(g => g.id === id);
      if (goal) {
        goal.currentAmount = parseFloat(goal.currentAmount) + parseFloat(data.amount);
      }
      return { data: goal };
    }

    return { data: {} };
  },

  get: async (url, config) => {
    await delay();
    const params = config?.params || {};

    if (url === '/api/auth/profile') {
      const stored = localStorage.getItem('user');
      return { data: stored ? JSON.parse(stored) : MOCK_USER };
    }

    if (url === '/api/transactions') {
      let result = [...transactions];
      if (params.type) result = result.filter(t => t.type === params.type);
      if (params.category) result = result.filter(t => t.category === params.category);
      if (params.startDate) result = result.filter(t => t.date >= params.startDate);
      if (params.endDate) result = result.filter(t => t.date <= params.endDate);
      if (params.query) {
        const q = params.query.toLowerCase();
        result = result.filter(t => t.description?.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
      }
      return { data: result };
    }

    if (url === '/api/transactions/summary') {
      const income = transactions.filter(t => t.type === 'INCOME').reduce((s, t) => s + parseFloat(t.amount), 0);
      const expense = transactions.filter(t => t.type === 'EXPENSE').reduce((s, t) => s + parseFloat(t.amount), 0);
      const now = new Date();
      const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const mIncome = transactions.filter(t => t.type === 'INCOME' && t.date.startsWith(monthStr)).reduce((s, t) => s + parseFloat(t.amount), 0);
      const mExpense = transactions.filter(t => t.type === 'EXPENSE' && t.date.startsWith(monthStr)).reduce((s, t) => s + parseFloat(t.amount), 0);
      const savings = mIncome - mExpense;
      const rate = mIncome > 0 ? ((savings / mIncome) * 100).toFixed(2) : 0;
      return {
        data: {
          totalIncome: income.toFixed(2),
          totalExpenses: expense.toFixed(2),
          remainingBalance: (income - expense).toFixed(2),
          monthlySavings: savings.toFixed(2),
          savingsRate: rate
        }
      };
    }

    if (url === '/api/transactions/categories') {
      let result = [...transactions].filter(t => t.type === 'EXPENSE');
      if (params.startDate) result = result.filter(t => t.date >= params.startDate);
      if (params.endDate) result = result.filter(t => t.date <= params.endDate);
      const map = {};
      result.forEach(t => {
        map[t.category] = (map[t.category] || 0) + parseFloat(t.amount);
      });
      return { data: map };
    }

    if (url === '/api/budgets') {
      let result = [...budgets];
      if (params.month) result = result.filter(b => b.month === params.month);
      return { data: result };
    }

    if (url === '/api/goals') {
      return { data: goals };
    }

    if (url.match(/\/api\/goals\/\d+$/)) {
      const id = parseInt(url.split('/').pop());
      return { data: goals.find(g => g.id === id) };
    }

    if (url === '/api/notifications') {
      let result = [...notifications];
      if (params.unreadOnly === 'true') result = result.filter(n => !n.readStatus);
      return { data: result };
    }

    if (url === '/api/notifications/unread-count') {
      return { data: { count: notifications.filter(n => !n.readStatus).length } };
    }

    if (url === '/api/ai/insights') {
      return { data: MOCK_INSIGHTS };
    }

    return { data: {} };
  },

  put: async (url, data) => {
    await delay();

    if (url === '/api/auth/profile') {
      return { data: { ...JSON.parse(localStorage.getItem('user') || '{}'), ...data } };
    }

    // Update transaction
    if (url.match(/\/api\/transactions\/\d+$/)) {
      const id = parseInt(url.split('/').pop());
      const idx = transactions.findIndex(t => t.id === id);
      if (idx !== -1) transactions[idx] = { ...transactions[idx], ...data };
      return { data: transactions[idx] };
    }

    // Mark notification as read
    if (url.match(/\/api\/notifications\/\d+\/read$/)) {
      const id = parseInt(url.split('/')[3]);
      const n = notifications.find(n => n.id === id);
      if (n) n.readStatus = true;
      return { data: { message: 'Marked as read' } };
    }

    if (url === '/api/notifications/read-all') {
      notifications.forEach(n => n.readStatus = true);
      return { data: { message: 'All marked as read' } };
    }

    // Update goal
    if (url.match(/\/api\/goals\/\d+$/)) {
      const id = parseInt(url.split('/').pop());
      const idx = goals.findIndex(g => g.id === id);
      if (idx !== -1) goals[idx] = { ...goals[idx], ...data };
      return { data: goals[idx] };
    }

    return { data: {} };
  },

  delete: async (url) => {
    await delay();

    if (url.match(/\/api\/transactions\/\d+$/)) {
      const id = parseInt(url.split('/').pop());
      transactions = transactions.filter(t => t.id !== id);
      return { data: { message: 'Deleted' } };
    }

    if (url.match(/\/api\/budgets\/\d+$/)) {
      const id = parseInt(url.split('/').pop());
      budgets = budgets.filter(b => b.id !== id);
      return { data: { message: 'Deleted' } };
    }

    if (url.match(/\/api\/goals\/\d+$/)) {
      const id = parseInt(url.split('/').pop());
      goals = goals.filter(g => g.id !== id);
      return { data: { message: 'Deleted' } };
    }

    return { data: { message: 'Deleted' } };
  },
};

export default mockApi;
