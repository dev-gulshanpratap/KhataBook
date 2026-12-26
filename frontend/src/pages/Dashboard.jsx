import { useCallback, useEffect, useState } from 'react';
import {
  addCustomer,
  addTransaction,
  downloadTransactionsCsv,
  getCustomers,
  getSummary,
  getTransactions,
} from '../api/api.js';
import { BalanceSplitBar, CashFlowChart } from '../components/Charts.jsx';
import CustomerModal from '../components/CustomerModal.jsx';
import {
  AlertIcon,
  DownloadIcon,
  ExchangeIcon,
  PlusIcon,
  RefreshIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons.jsx';
import TransactionModal from '../components/TransactionModal.jsx';
import { avatarColors, formatINR, formatPaymentMode, initials } from '../utils/format.js';

export default function Dashboard({ onNavigate, onOpenLedger, onNotify, onApiStatus }) {
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [custMap, setCustMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddCust, setShowAddCust] = useState(false);
  const [showAddTxn, setShowAddTxn] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, txns, cs] = await Promise.all([
        getSummary(),
        getTransactions(),
        getCustomers(),
      ]);
      setSummary(s);
      setCustomers(cs);
      const map = {};
      cs.forEach((c) => {
        map[c.id] = c.name;
      });
      setCustMap(map);
      setRecent([...txns].reverse().slice(0, 6));
      onApiStatus?.('online');
    } catch (err) {
      setError(err.message || 'Unable to connect to the backend API.');
      onApiStatus?.('offline');
    } finally {
      setLoading(false);
    }
  }, [onApiStatus]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddCustomer = async (payload) => {
    await addCustomer(payload);
    setShowAddCust(false);
    onNotify?.('Customer added successfully.', 'ok');
    load();
  };

  const handleAddTransaction = async (payload) => {
    await addTransaction(payload);
    setShowAddTxn(false);
    onNotify?.('Transaction recorded.', 'ok');
    load();
  };

  const handleExport = async () => {
    try {
      await downloadTransactionsCsv();
      onNotify?.('Transactions CSV exported.', 'ok');
    } catch (err) {
      onNotify?.(err.message || 'Export failed.', 'err');
    }
  };

  if (loading) {
    return (
      <>
        <div className="topbar">
          <span className="topbar-title">Dashboard</span>
        </div>
        <div className="loading">Loading dashboard…</div>
      </>
    );
  }

  const net = summary?.netPosition ?? 0;
  const pendingAccounts = (summary?.balanceSheet || [])
    .filter((row) => Math.abs(row.balance) > 0)
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
    .slice(0, 5);

  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="topbar-title">Dashboard</h1>
          <div className="topbar-sub">
            {summary?.totalCustomers ?? 0} customers · {summary?.totalTransactions ?? 0} ledger entries
          </div>
        </div>
        <div className="topbar-actions no-print">
          <button type="button" className="btn btn-sm-hide" onClick={handleExport}>
            <DownloadIcon size={15} />
            <span>Export CSV</span>
          </button>
          <button type="button" className="btn" onClick={() => setShowAddTxn(true)} disabled={customers.length === 0}>
            <ExchangeIcon size={15} />
            <span>Record Txn</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowAddCust(true)}>
            <PlusIcon size={15} />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      <div className="content">
        {error && (
          <div className="banner-error">
            <div className="banner-msg">
              <AlertIcon size={17} />
              <span>{error} Make sure the Spring Boot backend is running on port 8080.</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={load}>
              <RefreshIcon size={14} /> Retry
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">To Collect (CR)</span>
              <span className="stat-icon stat-icon-green"><TrendingUpIcon size={16} /></span>
            </div>
            <div className="stat-val green tabular">{formatINR(summary?.totalToCollect ?? 0, { decimals: true })}</div>
            <div className="stat-hint">
              {(summary?.customersOwingYou ?? 0)} {(summary?.customersOwingYou ?? 0) === 1 ? 'customer' : 'customers'} owing you
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">To Pay (DR)</span>
              <span className="stat-icon stat-icon-red"><TrendingDownIcon size={16} /></span>
            </div>
            <div className="stat-val red tabular">{formatINR(summary?.totalToPay ?? 0, { decimals: true })}</div>
            <div className="stat-hint">
              {(summary?.customersYouOwe ?? 0)} {(summary?.customersYouOwe ?? 0) === 1 ? 'customer' : 'customers'} you owe
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">Net Position</span>
              <span className="stat-icon stat-icon-gold"><WalletIcon size={16} /></span>
            </div>
            <div className={`stat-val tabular ${net >= 0 ? 'green' : 'red'}`}>
              {formatINR(net, { decimals: true, signed: true })}
            </div>
            <div className="stat-hint">Receivable minus payable</div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-label">Total Customers</span>
              <span className="stat-icon stat-icon-navy"><UsersIcon size={16} /></span>
            </div>
            <div className="stat-val tabular">{summary?.totalCustomers ?? 0}</div>
            <div className="stat-hint">
              {(summary?.settledAccounts ?? 0)} settled {(summary?.settledAccounts ?? 0) === 1 ? 'account' : 'accounts'}
            </div>
          </div>
        </div>

        {/* Analytics row */}
        <div className="dash-grid">
          <div className="card">
            <div className="card-head">
              <span className="card-title">Monthly Cash Flow</span>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('summary')}>
                Full Report
              </button>
            </div>
            <div className="card-body">
              <CashFlowChart data={summary?.monthlyTrend || []} />
              <div className="divider" />
              <BalanceSplitBar
                toCollect={summary?.totalToCollect ?? 0}
                toPay={summary?.totalToPay ?? 0}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <span className="card-title">Top Pending Balances</span>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('customers')}>
                All Customers
              </button>
            </div>
            {pendingAccounts.length === 0 ? (
              <div className="empty">All customer accounts are settled!</div>
            ) : (
              <div className="pending-list">
                {pendingAccounts.map((row) => {
                  const bal = row.balance;
                  const colors = avatarColors(row.customer.name);
                  return (
                    <button
                      type="button"
                      key={row.customer.id}
                      className="pending-item"
                      onClick={() => onOpenLedger(row.customer.id)}
                    >
                      <div className="cust-row">
                        <div className="avatar" style={{ background: colors.bg, color: colors.fg }}>
                          {initials(row.customer.name)}
                        </div>
                        <div className="pending-info">
                          <div className="cust-name">{row.customer.name}</div>
                          <div className="pending-meta">
                            {row.customer.phone || row.customer.address || `${row.transactionCount} entries`}
                          </div>
                        </div>
                      </div>
                      <div className={`pending-amt tabular ${bal > 0 ? 'text-green' : 'text-red'}`}>
                        {formatINR(bal, { decimals: true })} {bal > 0 ? 'CR' : 'DR'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-head">
            <span className="card-title">Recent Transactions</span>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('transactions')}>
              View All
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="empty">
              No transactions yet. Add a customer and record your first entry.
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Type</th>
                    <th className="text-right">Amount</th>
                    <th>Mode</th>
                    <th>Description</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((t) => {
                    const name = custMap[t.customerId] || `#${t.customerId}`;
                    const colors = avatarColors(name);
                    return (
                      <tr key={t.transactionId}>
                        <td>
                          <button
                            type="button"
                            className="link-row"
                            onClick={() => onOpenLedger(t.customerId)}
                          >
                            <span className="avatar" style={{ background: colors.bg, color: colors.fg }}>
                              {initials(name)}
                            </span>
                            <span className="cust-name">{name}</span>
                          </button>
                        </td>
                        <td>
                          <span className={`badge ${t.type === 'CREDIT' ? 'badge-cr' : 'badge-dr'}`}>
                            {t.type === 'CREDIT' ? 'Udhaar' : 'Jamah'}
                          </span>
                        </td>
                        <td className={`text-right tabular fw-600 ${t.type === 'CREDIT' ? 'text-green' : 'text-red'}`}>
                          {formatINR(t.amount, { decimals: true })}
                        </td>
                        <td>
                          {t.paymentMode ? (
                            <span className="mode-pill">{formatPaymentMode(t.paymentMode)}</span>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td className="muted">{t.description}</td>
                        <td className="muted nowrap">{t.date}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <CustomerModal
        open={showAddCust}
        onClose={() => setShowAddCust(false)}
        onSubmit={handleAddCustomer}
      />
      <TransactionModal
        open={showAddTxn}
        customers={customers}
        onClose={() => setShowAddTxn(false)}
        onSubmit={handleAddTransaction}
      />
    </>
  );
}
