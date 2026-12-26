import { useCallback, useEffect, useRef, useState } from 'react';
import { downloadBackupJson, getHealth } from './api/api.js';
import {
  CloseIcon,
  DashboardIcon,
  DatabaseIcon,
  ExchangeIcon,
  LedgerLogoIcon,
  MenuIcon,
  MoonIcon,
  ReportIcon,
  SunIcon,
  UsersIcon,
} from './components/Icons.jsx';
import Toast from './components/Toast.jsx';
import { BRAND } from './config/brand.js';
import Customers from './pages/Customers.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Summary from './pages/Summary.jsx';
import Transactions from './pages/Transactions.jsx';

const PAGES = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'customers', label: 'Customers', icon: UsersIcon },
  { id: 'transactions', label: 'Transactions', icon: ExchangeIcon },
  { id: 'summary', label: 'Summary', icon: ReportIcon },
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [selectedLedgerId, setSelectedLedgerId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('ledger_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [apiStatus, setApiStatus] = useState('checking'); // 'online' | 'offline' | 'checking'
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    try {
      localStorage.setItem('ledger_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    document.title = `${BRAND.name} — ${BRAND.subtitle}`;
  }, []);

  const checkHealth = useCallback(() => {
    getHealth()
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'));
  }, []);

  useEffect(() => {
    checkHealth();
    const id = setInterval(checkHealth, 30000);
    return () => clearInterval(id);
  }, [checkHealth]);

  const showToast = useCallback((msg, type = 'ok') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ msg, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const navigate = useCallback((nextPage) => {
    setPage(nextPage);
    if (nextPage !== 'customers') {
      setSelectedLedgerId(null);
    }
    setMobileMenuOpen(false);
  }, []);

  const openCustomerLedger = useCallback((customerId) => {
    setSelectedLedgerId(customerId);
    setPage('customers');
    setMobileMenuOpen(false);
  }, []);

  const handleBackup = async () => {
    try {
      const file = await downloadBackupJson();
      showToast(`Backup downloaded (${file}).`, 'ok');
    } catch (err) {
      showToast(err.message || 'Could not download backup.', 'err');
    }
  };

  return (
    <div className="app">
      {mobileMenuOpen && (
        <div className="drawer-backdrop no-print" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* ── Sidebar ── */}
      <aside className={`sidebar no-print ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="logo">
          <div className="logo-brand">
            <LedgerLogoIcon size={28} />
            <div>
              <div className="logo-title">{BRAND.name}</div>
              <div className="logo-sub">{BRAND.subtitle}</div>
            </div>
          </div>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="nav" aria-label="Main navigation">
          {PAGES.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.id}
                type="button"
                className={`nav-item ${page === p.id ? 'active' : ''}`}
                onClick={() => navigate(p.id)}
              >
                <Icon size={17} />
                <span>{p.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="status-row">
            <span className={`status-dot status-${apiStatus}`} />
            <span className="status-text">
              {apiStatus === 'online'
                ? 'API Connected'
                : apiStatus === 'offline'
                  ? 'API Offline'
                  : 'Connecting…'}
            </span>
          </div>

          <div className="sidebar-actions">
            <button
              type="button"
              className="sidebar-util-btn"
              onClick={handleBackup}
              title="Download JSON backup of all customers and transactions"
            >
              <DatabaseIcon size={14} />
              <span>Backup</span>
            </button>
            <button
              type="button"
              className="sidebar-util-btn"
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle color theme"
            >
              {darkMode ? <SunIcon size={14} /> : <MoonIcon size={14} />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>

          <div className="sidebar-note">{BRAND.footerNote}</div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="main">
        {/* Mobile header */}
        <header className="mobile-header no-print">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
          >
            <MenuIcon size={20} />
          </button>
          <div className="mobile-brand">
            <LedgerLogoIcon size={22} />
            <span>{BRAND.name}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDarkMode((d) => !d)}
            aria-label="Toggle color theme"
          >
            {darkMode ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>
        </header>

        {page === 'dashboard' && (
          <Dashboard
            onNavigate={navigate}
            onOpenLedger={openCustomerLedger}
            onNotify={showToast}
            onApiStatus={setApiStatus}
          />
        )}
        {page === 'customers' && (
          <Customers
            initialLedgerId={selectedLedgerId}
            onClearInitialLedger={() => setSelectedLedgerId(null)}
            onNotify={showToast}
            onApiStatus={setApiStatus}
          />
        )}
        {page === 'transactions' && (
          <Transactions
            onOpenLedger={openCustomerLedger}
            onNotify={showToast}
            onApiStatus={setApiStatus}
          />
        )}
        {page === 'summary' && (
          <Summary
            onOpenLedger={openCustomerLedger}
            onNotify={showToast}
            onApiStatus={setApiStatus}
          />
        )}
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
