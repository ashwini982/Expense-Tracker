# CopperFlow - Smart Expense Tracker & Analytics Web App

CopperFlow is a full-stack personal finance and expense tracking web application built strictly using:
- **Backend**: Pure **Java (JDK 17)** (`com.sun.net.httpserver.HttpServer`, `javax.crypto`, pure Java JSON & PDF generators) + **JDBC** (`java.sql.*`)
- **Database**: **MySQL** (`mysql-connector-j-8.3.0`)
- **Frontend**: Pure **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** with HTML5 `<canvas>` interactive charts

*(No Spring Boot, no Hibernate/JPA, no React, no Vite, no Tailwind, and no Node.js required.)*

---

## Project Structure
```
tracker/
├── database/
│   └── schema.sql                       # MySQL tables schema
├── src/com/tracker/
│   ├── config/DatabaseConfig.java       # Pure JDBC MySQL connection & auto-schema setup
│   ├── model/                           # Java POJOs (User, Transaction, Budget, SavingsGoal, Notification)
│   ├── dao/                             # Pure JDBC PreparedStatement DAOs
│   ├── service/AIService.java           # Rule-based spending insights
│   ├── util/                            # Pure Java JSON parser/serializer, PBKDF2/HMAC auth, PDF generator
│   └── server/                          # JDK HttpServer static + REST API router
├── web/
│   ├── index.html                       # Single-page web app shell
│   ├── css/styles.css                   # Glassmorphic CSS3 + 5 switchable themes
│   └── js/
│       ├── api.js                       # Fetch API client & CSV/PDF download helper
│       ├── charts.js                    # Pure HTML5 Canvas bar, donut & line charts
│       └── app.js                       # Client router, views & slide-over drawer
└── start-webapp.bat                     # Compiles & runs the full web app on http://localhost:8080
```

---

## How to Run (Single Localhost)

1. Make sure **MySQL** is running on `127.0.0.1:3300` (username `root`, password `root` — configurable via `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` environment variables).
2. Run **one single command** in PowerShell inside `C:\Users\Lenovo\Desktop\tracker`:
   ```powershell
   cd C:\Users\Lenovo\Desktop\tracker
   .\start-webapp.bat
   ```
   This builds the React UI (`frontend/dist`), compiles the pure Java + JDBC backend, seeds `demo` / `demo123` with **1,000 records**, and serves everything on **one single URL**:
3. Open your browser at:
   **http://localhost:8080**

---

## Features
- **Auth Portal**: Register (automatically signs in and opens the dashboard), Sign In, Forgot/Reset Password.
- **Dashboard**: Total Income, Total Expenses, Remaining Balance, Monthly Savings Rate, 6-month Cash Flow Bar Chart, Category Expenses Donut Chart, Savings Trend Line Chart, AI Spending Advisor, Recent Transactions, Monthly Budget Progress.
- **Transactions (Ledger Registry)**: Search, filter by type/category/date range, Add/Edit via slide-over drawer, Delete, CSV & PDF exports.
- **Category Budgets**: Monthly spending limits per category with automatic overspend alerts.
- **Savings Space**: Savings targets, deadlines, incremental `+ Add Funds` deposits, and achievement notifications.
- **Reports**: Daily/Weekly/Monthly/Yearly presets + custom date range analytics and CSV/PDF download.
- **Themes & Preferences**: Switch between 5 CSS themes (Light Core, Dark Slate, Blue Cyber, Neon Purple, Emerald Forest) and select display currency (`$`, `€`, `£`, `¥`, `₹`).
