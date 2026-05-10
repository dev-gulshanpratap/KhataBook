import { useEffect, useState } from 'react';
import { getTransactions, getCustomers, addTransaction } from '../api/api.js';

const fmt = (n) => '₹' + Math.abs(n||0).toLocaleString('en-IN');
const initials = (name='') => name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();

export default function Transactions() {
  const [txns,      setTxns]      = useState([]);
  const [customers, setCustomers] = useState([]);
  const [custMap,   setCustMap]   = useState({});
  const [search,    setSearch]    = useState('');
  const [showAdd,   setShowAdd]   = useState(false);
  const [form,      setForm]      = useState({ customerId:'', type:'CREDIT', amount:'', description:'' });
  const [alert,     setAlert]     = useState(null);
  const [loading,   setLoading]   = useState(true);

  const load = () => {
    Promise.all([getTransactions(), getCustomers()]).then(([t, cs]) => {
      setTxns([...t].reverse());
      setCustomers(cs);
      const map = {};
      cs.forEach(c => { map[c.id] = c.name; });
      setCustMap(map);
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, []);

  const filtered = txns.filter(t => {
    const q = search.toLowerCase();
    return (custMap[t.customerId]||'').toLowerCase().includes(q)
        || t.description.toLowerCase().includes(q);
  });

  const handleAdd = async () => {
    if (!form.customerId) { setAlert({msg:'Select a customer.',type:'err'}); return; }
    if (!form.amount || +form.amount<=0) { setAlert({msg:'Enter valid amount.',type:'err'}); return; }
    const res = await addTransaction({
      customerId:  parseInt(form.customerId),
      type:        form.type,
      amount:      parseFloat(form.amount),
      description: form.description,
    });
    if (res.success) {
      setShowAdd(false);
      setForm({customerId:'',type:'CREDIT',amount:'',description:''});
      load();
      setAlert({msg:'Transaction recorded!',type:'ok'});
    } else setAlert({msg:res.message,type:'err'});
    setTimeout(()=>setAlert(null),3000);
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <>
      <div className="topbar">
        <span className="topbar-title">Transactions</span>
        <button className="btn btn-primary" onClick={()=>setShowAdd(true)}>+ Record Transaction</button>
      </div>
      <div className="content">
        {alert && (
          <div className={`alert ${alert.type==='ok'?'alert-ok':'alert-err'}`} style={{marginBottom:16}}>
            {alert.msg}
          </div>
        )}
        <div className="card">
          <div className="card-head">
            <span className="card-title">All Transactions ({txns.length})</span>
          </div>
          <div className="search-wrap">
            <input className="search-input" placeholder="Search by customer, description..."
                   value={search} onChange={e=>setSearch(e.target.value)} />
          </div>
          <table>
            <thead>
              <tr><th>#</th><th>Customer</th><th>Type</th><th>Amount</th><th>Description</th><th>Date</th></tr>
            </thead>
            <tbody>
              {filtered.length===0 ? (
                <tr><td colSpan={6} className="empty">No transactions found</td></tr>
              ) : filtered.map(t=>(
                <tr key={t.transactionId}>
                  <td style={{color:'var(--text2)'}}>{t.transactionId}</td>
                  <td>
                    <div className="cust-row">
                      <div className="avatar">{initials(custMap[t.customerId]||'?')}</div>
                      <span className="cust-name">{custMap[t.customerId]||`#${t.customerId}`}</span>
                    </div>
                  </td>
                  <td><span className={`badge ${t.type==='CREDIT'?'badge-cr':'badge-dr'}`}>
                    {t.type==='CREDIT'?'Udhaar':'Jamah'}
                  </span></td>
                  <td style={{fontWeight:600}}>{fmt(t.amount)}</td>
                  <td style={{color:'var(--text2)'}}>{t.description}</td>
                  <td style={{color:'var(--text2)'}}>{t.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="overlay" onClick={e=>e.target===e.currentTarget&&setShowAdd(false)}>
          <div className="modal">
            <div className="modal-head">Record Transaction</div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select className="form-input" value={form.customerId}
                        onChange={e=>setForm({...form,customerId:e.target.value})}>
                  <option value="">Select Customer</option>
                  {customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <div className="type-tabs">
                  <button className={`type-tab ${form.type==='CREDIT'?'sel-cr':''}`}
                          onClick={()=>setForm({...form,type:'CREDIT'})}>Credit (Udhaar)</button>
                  <button className={`type-tab ${form.type==='DEBIT'?'sel-dr':''}`}
                          onClick={()=>setForm({...form,type:'DEBIT'})}>Debit (Jamah)</button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (Rs.) *</label>
                <input className="form-input" type="number" placeholder="0.00"
                       value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" placeholder="e.g. Goods sold"
                       value={form.description} onChange={e=>setForm({...form,description:e.target.value})} />
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={()=>setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Record</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
