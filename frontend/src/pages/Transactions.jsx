import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addTransaction,
  deleteTransaction,
  downloadTransactionsCsv,
  getCustomers,
  getTransactions,
  updateTransaction,
} from '../api/api.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import {
  AlertIcon,
  DownloadIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons.jsx';
import TransactionModal from '../components/TransactionModal.jsx';
import {
  avatarColors,
  formatINR,
  formatPaymentMode,
  initials,
  PAYMENT_MODES,
} from '../utils/format.js';

export default function Transactions({ onOpenLedger, onNotify, onApiStatus }) {
  const [txns, setTxns] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [custMap, setCustMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [customerFilter, setCustomerFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NEWEST'); // NEWEST | OLDEST | AMOUNT_DESC

  const [txnModal, setTxnModal] = useState({ open: false, initial: null, isEdit: false });
  const [confirmState, setConfirmState] = useState({ open: false, busy: false });

  const load = useCallback(async () => {
    setError('');
    try {
      const [t, cs] = await Promise.all([getTransactions(), getCustomers()]);
      setTxns(t);
      setCustomers(cs);
      const map = {};
      cs.forEach((c) => {
        map[c.id] = c.name;
      });
      setCustMap(map);
      onApiStatus?.('online');
    } catch (err) {
      setError(err.message || 'Could not load transactions.');
      onApiStatus?.('offline');
    } finally {
      setLoading(false);
    }
  }, [onApiStatus]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = txns.filter((t) => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (customerFilter && String(t.customerId) !== customerFilter) return false;
      if (modeFilter !== 'ALL') {
        if (modeFilter === 'UNSPECIFIED' && t.paymentMode) return false;
        if (modeFilter !== 'UNSPECIFIED' && t.paymentMode !== modeFilter) return false;
      }
      if (!q) return true;
      const name = (custMap[t.customerId] || '').toLowerCase();
      const desc = (t.description || '').toLowerCase();
      const date = (t.date || '').toLowerCase();
      return name.includes(q) || desc.includes(q) || date.includes(q);
    });

    if (sortBy === 'NEWEST') {
      list.sort((a, b) => b.transactionId - a.transactionId);
    } else if (sortBy === 'OLDEST') {
      list.sort((a, b) => a.transactionId - b.transactionId);
    } else if (sortBy === 'AMOUNT_DESC') {
      list.sort((a, b) => b.amount - a.amount);
    }
    return list;
  }, [txns, search, typeFilter, customerFilter, modeFilter, sortBy, custMap]);

  const totals = useMemo(() => {
    let cr = 0;
    let dr = 0;
    for (const t of filtered) {
      if (t.type === 'CREDIT') cr += Number(t.amount) || 0;
      else dr += Number(t.amount) || 0;
    }
    return { cr, dr, net: cr - dr };
  }, [filtered]);

  const handleSave = async (payload) => {
    if (txnModal.isEdit && txnModal.initial?.transactionId) {
      await updateTransaction(txnModal.initial.transactionId, payload);
      onNotify?.('Transaction updated.', 'ok');
    } else {
      await addTransaction(payload);
      onNotify?.('Transaction recorded!', 'ok');
    }
    setTxnModal({ open: false, initial: null, isEdit: false });
    load();
  };

  const askDelete = (txn) => {
    setConfirmState({
      open: true,
      busy: false,
      title: 'Delete Transaction',
      message: `Delete entry #${txn.transactionId} (${formatINR(txn.amount, { decimals: true })}) for ${custMap[txn.customerId] || `#${txn.customerId}`}?`,
      confirmLabel: 'Delete Entry',
      action: async () => {
        await deleteTransaction(txn.transactionId);
        onNotify?.('Transaction deleted.', 'ok');
        load();
      },
    });
  };

  const handleConfirm = async () => {
    setConfirmState((prev) => ({ ...prev, busy: true }));
    try {
      await confirmState.action?.();
      setConfirmState({ open: false, busy: false });
    } catch (err) {
      setConfirmState((prev) => ({ ...prev, busy: false }));
      onNotify?.(err.message || 'Delete failed.', 'err');
    }
  };

  const handleExport = async () => {
    try {
      await downloadTransactionsCsv({
        customerId: customerFilter || undefined,
        type: typeFilter,
        paymentMode: modeFilter,
        q: search.trim() || undefined,
      });
      onNotify?.('Filtered transactions exported as CSV.', 'ok');
    } catch (err) {
      onNotify?.(err.message || 'Export failed.', 'err');
    }
  };

  if (loading) {
    return (
      <>
        <div className="topbar"><span className="topbar-title">Transactions</span></div>
        <div className="loading">Loading transactions…</div>
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="topbar-title">Transactions</h1>
          <div className="topbar-sub">{txns.length} total recorded entries</div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn" onClick={handleExport}>
            <DownloadIcon size={15} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setTxnModal({ open: true, initial: null, isEdit: false })}
            disabled={customers.length === 0}
          >
            <PlusIcon size={15} />
            <span>Record Transaction</span>
          </button>
        </div>
      </div>

      <div className="content">
        {error && (
          <div className="banner-error">
            <div className="banner-msg">
              <AlertIcon size={17} />
              <span>{error}</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={load}>
              <RefreshIcon size={14} /> Retry
            </button>
          </div>
        )}

        {/* Filtered summary strip */}
        <div className="stats-grid stats-grid-3">
          <div className="stat-card">
            <div className="stat-label">Filtered Credit (Udhaar)</div>
            <div className="stat-val green tabular">{formatINR(totals.cr, { decimals: true })}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Filtered Debit (Jamah)</div>
            <div className="stat-val red tabular">{formatINR(totals.dr, { decimals: true })}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Filtered Net Flow</div>
            <div className={`stat-val tabular ${totals.net >= 0 ? 'green' : 'red'}`}>
              {formatINR(totals.net, { decimals: true, signed: true })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head card-head-wrap">
            <span className="card-title">Ledger Entries ({filtered.length})</span>
            <div className="pill-group">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'CREDIT', label: 'Udhaar (CR)' },
                { id: 'DEBIT', label: 'Jamah (DR)' },
              ].map((t) => (
                <button
                  type="button"
                  key={t.id}
                  className={`filter-pill ${typeFilter === t.id ? 'active' : ''}`}
                  onClick={() => setTypeFilter(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="toolbar toolbar-wrap">
            <div className="search-field">
              <SearchIcon size={15} className="search-icon" />
              <input
                className="search-input with-icon"
                placeholder="Search customer, description, or date…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-input toolbar-select"
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              aria-label="Filter by customer"
            >
              <option value="">All Customers</option>
              {customers.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              className="form-input toolbar-select"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              aria-label="Filter by payment mode"
            >
              <option value="ALL">All Modes</option>
              {PAYMENT_MODES.map((m) => (
                <option key={m.value || 'UNSPECIFIED'} value={m.value || 'UNSPECIFIED'}>
                  {m.label}
                </option>
              ))}
            </select>

            <select
              className="form-input toolbar-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort transactions"
            >
              <option value="NEWEST">Sort: Newest First</option>
              <option value="OLDEST">Sort: Oldest First</option>
              <option value="AMOUNT_DESC">Sort: Highest Amount</option>
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th className="text-right">Amount</th>
                  <th>Mode</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty">No matching transactions found.</td>
                  </tr>
                ) : (
                  filtered.map((t) => {
                    const name = custMap[t.customerId] || `#${t.customerId}`;
                    const colors = avatarColors(name);
                    return (
                      <tr key={t.transactionId}>
                        <td className="muted tabular">{t.transactionId}</td>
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
                        <td className="text-right">
                          <div className="action-row justify-end">
                            <button
                              type="button"
                              className="icon-btn-sm"
                              title="Edit entry"
                              aria-label={`Edit transaction ${t.transactionId}`}
                              onClick={() => setTxnModal({ open: true, initial: t, isEdit: true })}
                            >
                              <EditIcon size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn-sm icon-btn-danger"
                              title="Delete entry"
                              aria-label={`Delete transaction ${t.transactionId}`}
                              onClick={() => askDelete(t)}
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <TransactionModal
        open={txnModal.open}
        customers={customers}
        initial={txnModal.initial}
        isEdit={txnModal.isEdit}
        onClose={() => setTxnModal({ open: false, initial: null, isEdit: false })}
        onSubmit={handleSave}
      />
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        busy={confirmState.busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState({ open: false, busy: false })}
      />
    </>
  );
}
