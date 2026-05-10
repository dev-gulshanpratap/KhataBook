import { useEffect, useState } from 'react';
import {
  getCustomers, addCustomer, deleteCustomer,
  searchCustomers, getCustomerLedger, addTransaction
} from '../api/api.js';

const initials = (name = '') => name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
const fmt = (n) => '₹' + Math.abs(n || 0).toLocaleString('en-IN');

export default function Customers() {
  const [customers, setCustomers]   = useState([]);
  const [loading,   setLoading]     = useState(true);
  const [search,    setSearch]      = useState('');
  const [view,      setView]        = useState('list'); // 'list' | 'ledger'
  const [ledger,    setLedger]      = useState(null);
  const [showAdd,   setShowAdd]     = useState(false);
  const [showTxn,   setShowTxn]     = useState(false);
  const [txnCustId, setTxnCustId]   = useState(null);
  const [alert,     setAlert]       = useState(null);

  // Add Customer form state
  const [form, setForm] = useState({ name:'', phone:'', address:'' });
  // Transaction form state
  const [txnForm, setTxnForm] = useState({ type:'CREDIT', amount:'', description:'' });

  const load = () => {
    getCustomers().then(cs => { setCustomers(cs); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleSearch = (e) => {
    const q = e.target.value;
    setSearch(q);
    if (q.trim()) searchCustomers(q).then(setCustomers);
    else load();
  };

  const handleAddCustomer = async () => {
    if (!form.name.trim()) { showAlert('Name is required.', 'err'); return; }
    const res = await addCustomer(form);
    if (res.success) {
      setForm({ name:'', phone:'', address:'' });
      setShowAdd(false);
      load();
      showAlert('Customer added!', 'ok');
    } else showAlert(res.message, 'err');
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}" and all transactions?`)) return;
    const res = await deleteCustomer(id);
    if (res.success) { load(); showAlert('Customer deleted.', 'ok'); }
    else showAlert(res.message, 'err');
  };

  const openLedger = async (id) => {
    const data = await getCustomerLedger(id);
    setLedger(data);
    setView('ledger');
  };

  const openTxn = (custId) => {
    setTxnCustId(custId);
    setTxnForm({ type:'CREDIT', amount:'', description:'' });
    setShowTxn(true);
  };

  const handleAddTxn = async () => {
    if (!txnForm.amount || +txnForm.amount <= 0) { showAlert('Enter valid amount.', 'err'); return; }
    const res = await addTransaction({
      customerId:  txnCustId,
      type:        txnForm.type,
      amount:      parseFloat(txnForm.amount),
      description: txnForm.description,
    });
    if (res.success) {
      setShowTxn(false);
      load();
      if (view === 'ledger') openLedger(txnCustId);
      showAlert('Transaction recorded!', 'ok');
    } else showAlert(res.message, 'err');
  };

  const showAlert = (msg, type) => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 3000);
  };

  if (loading) return <div className="loading">Loading…</div>;

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">
          {view === 'ledger' ? `Ledger — ${ledger?.customer?.name}` : 'Customers'}
        </span>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          + Add Customer
        </button>
      </div>
      <div className="content">
        {alert && (
          <div className={`alert ${alert.type === 'ok' ? 'alert-ok' : 'alert-err'}`}
               style={{ marginBottom: 16 }}>
            {alert.msg}
          </div>
        )}

        {/* ── LEDGER VIEW ── */}
        {view === 'ledger' && ledger && (
          <>
            <button className="back-btn" onClick={() => setView('list')}>
              ← Back to Customers
            </button>
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-head">
                <div>
                  <div className="card-title">{ledger.customer.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>
                    📞 {ledger.customer.phone} &nbsp;·&nbsp; 📍 {ledger.customer.address}
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => openTxn(ledger.customer.id)}>
                  + Transaction
                </button>
              </div>
              <div className="ledger-stats">
                <div className="stat-card">
                  <div className="stat-label">Total Credit</div>
                  <div className="stat-val green">{fmt(ledger.totalCredit)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total Debit</div>
                  <div className="stat-val red">{fmt(ledger.totalDebit)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Net Balance</div>
                  <div className="stat-val" style={{
                    color: ledger.netBalance > 0 ? 'var(--green)'
                         : ledger.netBalance < 0 ? 'var(--red)' : 'inherit'
                  }}>
                    {ledger.netBalance !== 0 ? fmt(ledger.netBalance) + (ledger.netBalance > 0 ? ' CR' : ' DR') : 'Settled'}
                  </div>
                </div>
              </div>
              <table>
                <thead>
                  <tr><th>#</th><th>Type</th><th>Amount</th><th>Description</th><th>Date</th></tr>
                </thead>
                <tbody>
                  {ledger.transactions.length === 0 ? (
                    <tr><td colSpan={5} className="empty">No transactions</td></tr>
                  ) : ledger.transactions.map(t => (
                    <tr key={t.transactionId}>
                      <td style={{ color:'var(--text2)' }}>{t.transactionId}</td>
                      <td><span className={`badge ${t.type==='CREDIT'?'badge-cr':'badge-dr'}`}>
                        {t.type === 'CREDIT' ? 'Udhaar' : 'Jamah'}
                      </span></td>
                      <td style={{ fontWeight: 600 }}>{fmt(t.amount)}</td>
                      <td>{t.description}</td>
                      <td style={{ color:'var(--text2)' }}>{t.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── CUSTOMERS LIST ── */}
        {view === 'list' && (
          <div className="card">
            <div className="card-head">
              <span className="card-title">All Customers ({customers.length})</span>
            </div>
            <div className="search-wrap">
              <input className="search-input" placeholder="Search by name or phone…"
                     value={search} onChange={handleSearch} />
            </div>
            <table>
              <thead>
                <tr><th>Customer</th><th>Phone</th><th>Address</th><th>Balance</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr><td colSpan={5} className="empty">No customers found</td></tr>
                ) : customers.map(c => {
                  // Balance is not returned in list — use summary if needed
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="cust-row">
                          <div className="avatar">{initials(c.name)}</div>
                          <div><div className="cust-name">{c.name}</div></div>
                        </div>
                      </td>
                      <td>{c.phone || '—'}</td>
                      <td>{c.address || '—'}</td>
                      <td>
                        <button className="btn btn-sm" style={{ fontSize: 12 }}
                                onClick={() => openLedger(c.id)}>
                          View Balance
                        </button>
                      </td>
                      <td>
                        <div className="action-row">
                          <button className="btn btn-sm" onClick={() => openLedger(c.id)}>Ledger</button>
                          <button className="btn btn-sm btn-primary" onClick={() => openTxn(c.id)}>+ Txn</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c.id, c.name)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── ADD CUSTOMER MODAL ── */}
      {showAdd && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="modal">
            <div className="modal-head">Add New Customer</div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" placeholder="e.g. Ramesh Kumar"
                       value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" placeholder="e.g. 9876543210"
                       value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" placeholder="e.g. Amritsar, Punjab"
                       value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddCustomer}>Add Customer</button>
            </div>
          </div>
        </div>
      )}

      {/* ── ADD TRANSACTION MODAL ── */}
      {showTxn && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setShowTxn(false)}>
          <div className="modal">
            <div className="modal-head">Record Transaction</div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Type</label>
                <div className="type-tabs">
                  <button className={`type-tab ${txnForm.type==='CREDIT'?'sel-cr':''}`}
                          onClick={() => setTxnForm({...txnForm, type:'CREDIT'})}>
                    Credit (Udhaar)
                  </button>
                  <button className={`type-tab ${txnForm.type==='DEBIT'?'sel-dr':''}`}
                          onClick={() => setTxnForm({...txnForm, type:'DEBIT'})}>
                    Debit (Jamah)
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹) *</label>
                <input className="form-input" type="number" placeholder="0.00" min="1"
                       value={txnForm.amount} onChange={e => setTxnForm({...txnForm, amount: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" placeholder="e.g. Goods sold, Advance given"
                       value={txnForm.description} onChange={e => setTxnForm({...txnForm, description: e.target.value})} />
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setShowTxn(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddTxn}>Record</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
