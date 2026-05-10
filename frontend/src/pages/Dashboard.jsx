import { useEffect, useState } from 'react';
import { getSummary, getTransactions, getCustomers } from '../api/api.js';

export default function Dashboard({ onNavigate }) {
  const [summary, setSummary]   = useState(null);
  const [recent,  setRecent]    = useState([]);
  const [custs,   setCusts]     = useState({});
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([getSummary(), getTransactions(), getCustomers()])
      .then(([s, txns, cs]) => {
        setSummary(s);
        // Build id→name map
        const map = {};
        cs.forEach(c => { map[c.id] = c.name; });
        setCusts(map);
        // Recent 6 transactions (latest first)
        setRecent([...txns].reverse().slice(0, 6));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading dashboard…</div>;

  const fmt = (n) => '₹' + Math.abs(n).toLocaleString('en-IN');
  const initials = (name = '') => name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Dashboard</span>
        <button className="btn btn-primary" onClick={() => onNavigate('customers')}>
          + Add Customer
        </button>
      </div>
      <div className="content">
        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Customers</div>
            <div className="stat-val">{summary?.totalCustomers ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Transactions</div>
            <div className="stat-val">{summary?.totalTransactions ?? 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">To Collect (CR)</div>
            <div className="stat-val green">{fmt(summary?.totalToCollect ?? 0)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">To Pay (DR)</div>
            <div className="stat-val red">{fmt(summary?.totalToPay ?? 0)}</div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="card">
          <div className="card-head">
            <span className="card-title">Recent Transactions</span>
            <button className="btn btn-sm" onClick={() => onNavigate('transactions')}>
              View All
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="empty">No transactions yet. Add customers and record transactions!</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Customer</th><th>Type</th><th>Amount</th><th>Description</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(t => (
                  <tr key={t.transactionId}>
                    <td>
                      <div className="cust-row">
                        <div className="avatar">{initials(custs[t.customerId] || '?')}</div>
                        <span className="cust-name">{custs[t.customerId] || `#${t.customerId}`}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${t.type === 'CREDIT' ? 'badge-cr' : 'badge-dr'}`}>
                        {t.type === 'CREDIT' ? 'Udhaar' : 'Jamah'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{fmt(t.amount)}</td>
                    <td style={{ color: 'var(--text2)' }}>{t.description}</td>
                    <td style={{ color: 'var(--text2)' }}>{t.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
