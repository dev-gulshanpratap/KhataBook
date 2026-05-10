import { useState } from 'react';
import Dashboard    from './pages/Dashboard.jsx';
import Customers    from './pages/Customers.jsx';
import Transactions from './pages/Transactions.jsx';
import Summary      from './pages/Summary.jsx';

const PAGES = [
  { id: 'dashboard',    label: 'Dashboard',    icon: '▦' },
  { id: 'customers',    label: 'Customers',    icon: '◉' },
  { id: 'transactions', label: 'Transactions', icon: '⇄' },
  { id: 'summary',      label: 'Summary',      icon: '▤' },
];

export default function App() {
  const [page, setPage] = useState('dashboard');

  return (
    <div className="app">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-title">📒 Khata Book</div>
          <div className="logo-sub">Digital Ledger System</div>
        </div>
        <nav className="nav">
          {PAGES.map(p => (
            <button
              key={p.id}
              className={`nav-item ${page === p.id ? 'active' : ''}`}
              onClick={() => setPage(p.id)}
            >
              <span>{p.icon}</span> {p.label}
            </button>
          ))}
        </nav>
        <div style={{ padding: '16px 20px', marginTop: 'auto',
                      borderTop: '1px solid rgba(255,255,255,0.1)',
                      fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>
          Java + React · File Handling
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main">
        {page === 'dashboard'    && <Dashboard    onNavigate={setPage} />}
        {page === 'customers'    && <Customers    />}
        {page === 'transactions' && <Transactions />}
        {page === 'summary'      && <Summary      />}
      </div>
    </div>
  );
}
