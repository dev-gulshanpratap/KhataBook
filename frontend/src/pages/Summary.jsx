import { useEffect, useState } from 'react';
import { getSummary } from '../api/api.js';

const fmt = (n) => 'Rs.' + Math.abs(n||0).toLocaleString('en-IN', {minimumFractionDigits:2});
const initials = (name='') => name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

export default function Summary() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSummary().then(d => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="loading">Loading summary...</div>;
  if (!data)   return <div className="empty">Could not load summary.</div>;

  const net = data.netPosition;

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Summary Report</span>
      </div>
      <div className="content">
        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Customers Owing You</div>
            <div className="stat-val green">{data.customersOwingYou}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Customers You Owe</div>
            <div className="stat-val red">{data.customersYouOwe}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Settled Accounts</div>
            <div className="stat-val">{data.settledAccounts}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Net Position</div>
            <div className="stat-val" style={{color: net>=0?'var(--green)':'var(--red)'}}>
              {net>=0?'+':''}{fmt(net)}
            </div>
          </div>
        </div>

        {/* Totals */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:20}}>
          <div className="stat-card">
            <div className="stat-label">Total to Collect (CR)</div>
            <div className="stat-val green">{fmt(data.totalToCollect)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total to Pay (DR)</div>
            <div className="stat-val red">{fmt(data.totalToPay)}</div>
          </div>
        </div>

        {/* Balance Sheet Table */}
        <div className="card">
          <div className="card-head">
            <span className="card-title">Balance Sheet — All Customers</span>
            <span style={{fontSize:12,color:'var(--text2)'}}>
              {data.totalCustomers} customers · {data.totalTransactions} transactions
            </span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Total Credit</th>
                <th>Total Debit</th>
                <th>Net Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.balanceSheet.length === 0 ? (
                <tr><td colSpan={6} className="empty">No customers found</td></tr>
              ) : data.balanceSheet.map((row, i) => {
                const bal = row.balance;
                const status = bal > 0 ? 'Owes You'
                             : bal < 0 ? 'You Owe' : 'Settled';
                const cls    = bal > 0 ? 'badge-cr'
                             : bal < 0 ? 'badge-dr' : 'badge-settled';
                return (
                  <tr key={i}>
                    <td>
                      <div className="cust-row">
                        <div className="avatar">{initials(row.customer.name)}</div>
                        <span className="cust-name">{row.customer.name}</span>
                      </div>
                    </td>
                    <td style={{color:'var(--text2)'}}>{row.customer.phone||'—'}</td>
                    <td style={{color:'var(--green)',fontWeight:600}}>{fmt(row.totalCredit)}</td>
                    <td style={{color:'var(--red)',fontWeight:600}}>{fmt(row.totalDebit)}</td>
                    <td style={{
                      fontWeight: 700,
                      color: bal>0?'var(--green)':bal<0?'var(--red)':'inherit'
                    }}>
                      {bal!==0 ? fmt(bal)+' '+(bal>0?'CR':'DR') : 'Settled'}
                    </td>
                    <td><span className={`badge ${cls}`}>{status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
