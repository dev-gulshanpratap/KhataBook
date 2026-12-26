import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addCustomer,
  addTransaction,
  deleteCustomer,
  deleteTransaction,
  downloadCustomerLedgerCsv,
  getCustomerLedger,
  getSummary,
  updateCustomer,
  updateTransaction,
} from '../api/api.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import CustomerModal from '../components/CustomerModal.jsx';
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  CopyIcon,
  DownloadIcon,
  EditIcon,
  MessageIcon,
  PhoneIcon,
  PinIcon,
  PlusIcon,
  PrinterIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons.jsx';
import TransactionModal from '../components/TransactionModal.jsx';
import { BRAND } from '../config/brand.js';
import {
  avatarColors,
  buildReminderText,
  buildWhatsAppReminderUrl,
  formatINR,
  formatPaymentMode,
  initials,
  parseLedgerDate,
} from '../utils/format.js';

export default function Customers({
  initialLedgerId = null,
  onClearInitialLedger,
  onNotify,
  onApiStatus,
}) {
  const [rows, setRows] = useState([]); // enriched balanceSheet rows from /summary
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | OWING | OWE | SETTLED
  const [sortBy, setSortBy] = useState('NAME'); // NAME | DUE_DESC | OWE_ASC | RECENT

  const [view, setView] = useState('list'); // 'list' | 'ledger'
  const [ledger, setLedger] = useState(null);

  const [custModal, setCustModal] = useState({ open: false, customer: null });
  const [txnModal, setTxnModal] = useState({
    open: false,
    lockedCustomerId: null,
    initial: null,
    isEdit: false,
    title: null,
    txnId: null,
  });
  const [confirmState, setConfirmState] = useState({ open: false, busy: false });

  const load = useCallback(async () => {
    setError('');
    try {
      const summary = await getSummary();
      setRows(summary?.balanceSheet || []);
      onApiStatus?.('online');
    } catch (err) {
      setError(err.message || 'Failed to load customers.');
      onApiStatus?.('offline');
    } finally {
      setLoading(false);
    }
  }, [onApiStatus]);

  useEffect(() => {
    load();
  }, [load]);

  const openLedger = useCallback(
    async (id) => {
      try {
        const data = await getCustomerLedger(id);
        setLedger(data);
        setView('ledger');
      } catch (err) {
        onNotify?.(err.message || 'Could not load customer ledger.', 'err');
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (initialLedgerId) {
      openLedger(initialLedgerId);
      onClearInitialLedger?.();
    }
  }, [initialLedgerId, openLedger, onClearInitialLedger]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((row) => {
      const bal = row.balance;
      if (statusFilter === 'OWING' && !(bal > 0)) return false;
      if (statusFilter === 'OWE' && !(bal < 0)) return false;
      if (statusFilter === 'SETTLED' && bal !== 0) return false;
      if (!q) return true;
      const c = row.customer;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'DUE_DESC') return b.balance - a.balance;
      if (sortBy === 'OWE_ASC') return a.balance - b.balance;
      if (sortBy === 'RECENT') {
        return parseLedgerDate(b.lastTransactionDate) - parseLedgerDate(a.lastTransactionDate);
      }
      return a.customer.name.localeCompare(b.customer.name);
    });
    return list;
  }, [rows, search, statusFilter, sortBy]);

  const handleSaveCustomer = async (payload) => {
    if (custModal.customer) {
      await updateCustomer(custModal.customer.id, payload);
      onNotify?.('Customer updated.', 'ok');
      if (view === 'ledger' && ledger?.customer?.id === custModal.customer.id) {
        openLedger(custModal.customer.id);
      }
    } else {
      await addCustomer(payload);
      onNotify?.('Customer added!', 'ok');
    }
    setCustModal({ open: false, customer: null });
    load();
  };

  const askDeleteCustomer = (customer) => {
    setConfirmState({
      open: true,
      busy: false,
      title: 'Delete Customer',
      message: `Delete "${customer.name}" and all linked transactions? This cannot be undone.`,
      confirmLabel: 'Delete Customer',
      action: async () => {
        await deleteCustomer(customer.id);
        onNotify?.('Customer deleted.', 'ok');
        if (view === 'ledger' && ledger?.customer?.id === customer.id) {
          setView('list');
          setLedger(null);
        }
        load();
      },
    });
  };

  const askDeleteTxn = (txn) => {
    setConfirmState({
      open: true,
      busy: false,
      title: 'Delete Transaction',
      message: `Delete entry #${txn.transactionId} (${formatINR(txn.amount, { decimals: true })})? Customer balance will be recalculated automatically.`,
      confirmLabel: 'Delete Entry',
      action: async () => {
        await deleteTransaction(txn.transactionId);
        onNotify?.('Transaction deleted.', 'ok');
        load();
        if (view === 'ledger' && ledger?.customer?.id) {
          openLedger(ledger.customer.id);
        }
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
      onNotify?.(err.message || 'Action failed.', 'err');
    }
  };

  const handleSaveTxn = async (payload) => {
    if (txnModal.isEdit && txnModal.txnId) {
      await updateTransaction(txnModal.txnId, payload);
      onNotify?.('Transaction updated.', 'ok');
    } else {
      await addTransaction(payload);
      onNotify?.('Transaction recorded!', 'ok');
    }
    const targetCustId = payload.customerId;
    setTxnModal({ open: false, lockedCustomerId: null, initial: null, isEdit: false, title: null, txnId: null });
    load();
    if (view === 'ledger') {
      openLedger(targetCustId);
    }
  };

  const openSettleModal = () => {
    if (!ledger || ledger.netBalance === 0) return;
    const isOwing = ledger.netBalance > 0;
    setTxnModal({
      open: true,
      lockedCustomerId: ledger.customer.id,
      initial: {
        type: isOwing ? 'DEBIT' : 'CREDIT',
        amount: Math.abs(ledger.netBalance).toFixed(2),
        paymentMode: 'UPI',
        description: 'Full settlement',
      },
      isEdit: false,
      title: `Settle Balance — ${ledger.customer.name}`,
      txnId: null,
    });
  };

  const handleCopyReminder = async () => {
    if (!ledger) return;
    const text = buildReminderText(ledger.customer, ledger.netBalance);
    try {
      await navigator.clipboard.writeText(text);
      onNotify?.('Payment reminder copied to clipboard!', 'ok');
    } catch {
      onNotify?.('Clipboard unavailable — use WhatsApp button instead.', 'err');
    }
  };

  const handleExportLedger = async () => {
    if (!ledger) return;
    try {
      await downloadCustomerLedgerCsv(ledger.customer.id, ledger.customer.name);
      onNotify?.('Customer ledger CSV exported.', 'ok');
    } catch (err) {
      onNotify?.(err.message || 'Export failed.', 'err');
    }
  };

  if (loading) {
    return (
      <>
        <div className="topbar"><span className="topbar-title">Customers</span></div>
        <div className="loading">Loading customers…</div>
      </>
    );
  }

  return (
    <>
      <div className="topbar no-print">
        <div>
          <h1 className="topbar-title">
            {view === 'ledger' ? `Ledger — ${ledger?.customer?.name}` : 'Customers'}
          </h1>
          <div className="topbar-sub">
            {view === 'ledger'
              ? `${ledger?.transactionCount ?? 0} ${(ledger?.transactionCount ?? 0) === 1 ? 'transaction' : 'transactions'}`
              : `${rows.length} registered ${rows.length === 1 ? 'account' : 'accounts'}`}
          </div>
        </div>
        <div className="topbar-actions">
          {view === 'ledger' && ledger ? (
            <>
              <button type="button" className="btn" onClick={handleExportLedger}>
                <DownloadIcon size={15} />
                <span>CSV</span>
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                <PrinterIcon size={15} />
                <span>Print</span>
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  setTxnModal({
                    open: true,
                    lockedCustomerId: ledger.customer.id,
                    initial: null,
                    isEdit: false,
                    title: null,
                    txnId: null,
                  })
                }
              >
                <PlusIcon size={15} />
                <span>Transaction</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCustModal({ open: true, customer: null })}
            >
              <PlusIcon size={15} />
              <span>Add Customer</span>
            </button>
          )}
        </div>
      </div>

      <div className="content">
        {error && (
          <div className="banner-error no-print">
            <div className="banner-msg">
              <AlertIcon size={17} />
              <span>{error}</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={load}>
              <RefreshIcon size={14} /> Retry
            </button>
          </div>
        )}

        {/* ── LEDGER VIEW ── */}
        {view === 'ledger' && ledger && (
          <div className="print-statement">
            <button type="button" className="back-btn no-print" onClick={() => setView('list')}>
              <ArrowLeftIcon size={15} /> Back to Customers
            </button>

            <div className="print-only-header">
              <h2>{BRAND.name} — Customer Statement</h2>
              <p>Generated on {new Date().toLocaleDateString('en-IN')}</p>
            </div>

            <div className="card">
              <div className="card-head card-head-wrap">
                <div className="cust-row">
                  <div
                    className="avatar avatar-lg"
                    style={{
                      background: avatarColors(ledger.customer.name).bg,
                      color: avatarColors(ledger.customer.name).fg,
                    }}
                  >
                    {initials(ledger.customer.name)}
                  </div>
                  <div>
                    <div className="card-title">{ledger.customer.name}</div>
                    <div className="ledger-meta">
                      {ledger.customer.phone && (
                        <span><PhoneIcon size={12} /> {ledger.customer.phone}</span>
                      )}
                      {ledger.customer.address && (
                        <span><PinIcon size={12} /> {ledger.customer.address}</span>
                      )}
                      {!ledger.customer.phone && !ledger.customer.address && (
                        <span className="muted">No contact details added</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="action-row wrap no-print">
                  {ledger.netBalance !== 0 && (
                    <button type="button" className="btn btn-sm btn-success" onClick={openSettleModal}>
                      <CheckCircleIcon size={14} /> Settle Up
                    </button>
                  )}
                  <a
                    className="btn btn-sm btn-whatsapp"
                    href={buildWhatsAppReminderUrl(ledger.customer, ledger.netBalance)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageIcon size={14} /> WhatsApp
                  </a>
                  <button type="button" className="btn btn-sm" onClick={handleCopyReminder} title="Copy reminder message">
                    <CopyIcon size={14} /> Copy
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setCustModal({ open: true, customer: ledger.customer })}
                  >
                    <EditIcon size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => askDeleteCustomer(ledger.customer)}
                  >
                    <TrashIcon size={14} /> Delete
                  </button>
                </div>
              </div>

              <div className="ledger-stats">
                <div className="stat-card">
                  <div className="stat-label">Total Credit (Udhaar)</div>
                  <div className="stat-val green tabular">{formatINR(ledger.totalCredit, { decimals: true })}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total Debit (Jamah)</div>
                  <div className="stat-val red tabular">{formatINR(ledger.totalDebit, { decimals: true })}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Net Balance</div>
                  <div
                    className={`stat-val tabular ${
                      ledger.netBalance > 0 ? 'green' : ledger.netBalance < 0 ? 'red' : ''
                    }`}
                  >
                    {ledger.netBalance !== 0
                      ? `${formatINR(ledger.netBalance, { decimals: true })} ${ledger.netBalance > 0 ? 'CR' : 'DR'}`
                      : 'Settled'}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total Entries</div>
                  <div className="stat-val tabular">{ledger.transactionCount ?? ledger.transactions.length}</div>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Type</th>
                      <th className="text-right">Amount</th>
                      <th className="text-right">Running Balance</th>
                      <th>Mode</th>
                      <th>Description</th>
                      <th>Date</th>
                      <th className="no-print text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(ledger.entries || []).length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty">No transactions recorded for this customer yet.</td>
                      </tr>
                    ) : (
                      (ledger.entries || []).map(({ transaction: t, runningBalance }) => (
                        <tr key={t.transactionId}>
                          <td className="muted tabular">{t.transactionId}</td>
                          <td>
                            <span className={`badge ${t.type === 'CREDIT' ? 'badge-cr' : 'badge-dr'}`}>
                              {t.type === 'CREDIT' ? 'Udhaar' : 'Jamah'}
                            </span>
                          </td>
                          <td className={`text-right tabular fw-600 ${t.type === 'CREDIT' ? 'text-green' : 'text-red'}`}>
                            {formatINR(t.amount, { decimals: true })}
                          </td>
                          <td
                            className={`text-right tabular fw-600 ${
                              runningBalance > 0 ? 'text-green' : runningBalance < 0 ? 'text-red' : 'muted'
                            }`}
                          >
                            {runningBalance === 0
                              ? '₹0.00'
                              : `${formatINR(runningBalance, { decimals: true })} ${runningBalance > 0 ? 'CR' : 'DR'}`}
                          </td>
                          <td>
                            {t.paymentMode ? (
                              <span className="mode-pill">{formatPaymentMode(t.paymentMode)}</span>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </td>
                          <td>{t.description}</td>
                          <td className="muted nowrap">{t.date}</td>
                          <td className="no-print text-right">
                            <div className="action-row justify-end">
                              <button
                                type="button"
                                className="icon-btn-sm"
                                title="Edit entry"
                                aria-label="Edit transaction"
                                onClick={() =>
                                  setTxnModal({
                                    open: true,
                                    lockedCustomerId: ledger.customer.id,
                                    initial: t,
                                    isEdit: true,
                                    title: `Edit Entry #${t.transactionId}`,
                                    txnId: t.transactionId,
                                  })
                                }
                              >
                                <EditIcon size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn-sm icon-btn-danger"
                                title="Delete entry"
                                aria-label="Delete transaction"
                                onClick={() => askDeleteTxn(t)}
                              >
                                <TrashIcon size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── CUSTOMERS LIST ── */}
        {view === 'list' && (
          <div className="card">
            <div className="card-head card-head-wrap">
              <span className="card-title">All Customers ({filteredRows.length})</span>
              <div className="pill-group">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'OWING', label: 'Owes You' },
                  { id: 'OWE', label: 'You Owe' },
                  { id: 'SETTLED', label: 'Settled' },
                ].map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    className={`filter-pill ${statusFilter === f.id ? 'active' : ''}`}
                    onClick={() => setStatusFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="toolbar">
              <div className="search-field">
                <SearchIcon size={15} className="search-icon" />
                <input
                  className="search-input with-icon"
                  placeholder="Search by name, phone, or address…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="form-input toolbar-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort customers"
              >
                <option value="NAME">Sort: Name (A–Z)</option>
                <option value="DUE_DESC">Sort: Highest Due (CR)</option>
                <option value="OWE_ASC">Sort: Highest Payable (DR)</option>
                <option value="RECENT">Sort: Most Recent</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th className="text-right">Net Balance</th>
                    <th>Last Activity</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty">No matching customers found.</td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => {
                      const c = row.customer;
                      const bal = row.balance;
                      const colors = avatarColors(c.name);
                      return (
                        <tr key={c.id}>
                          <td>
                            <button
                              type="button"
                              className="link-row"
                              onClick={() => openLedger(c.id)}
                            >
                              <span className="avatar" style={{ background: colors.bg, color: colors.fg }}>
                                {initials(c.name)}
                              </span>
                              <div>
                                <div className="cust-name">{c.name}</div>
                                <div className="row-sub">
                                  {row.transactionCount} {row.transactionCount === 1 ? 'entry' : 'entries'}
                                </div>
                              </div>
                            </button>
                          </td>
                          <td className="tabular">{c.phone || <span className="muted">—</span>}</td>
                          <td className="muted">{c.address || '—'}</td>
                          <td className="text-right">
                            {bal === 0 ? (
                              <span className="badge badge-settled">Settled</span>
                            ) : (
                              <span className={`tabular fw-700 ${bal > 0 ? 'text-green' : 'text-red'}`}>
                                {formatINR(bal, { decimals: true })} {bal > 0 ? 'CR' : 'DR'}
                              </span>
                            )}
                          </td>
                          <td className="muted nowrap">{row.lastTransactionDate || '—'}</td>
                          <td className="text-right">
                            <div className="action-row justify-end">
                              <button type="button" className="btn btn-sm" onClick={() => openLedger(c.id)}>
                                Ledger
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() =>
                                  setTxnModal({
                                    open: true,
                                    lockedCustomerId: c.id,
                                    initial: null,
                                    isEdit: false,
                                    title: `New Entry — ${c.name}`,
                                    txnId: null,
                                  })
                                }
                              >
                                + Txn
                              </button>
                              <button
                                type="button"
                                className="icon-btn-sm"
                                title="Edit customer"
                                aria-label={`Edit ${c.name}`}
                                onClick={() => setCustModal({ open: true, customer: c })}
                              >
                                <EditIcon size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn-sm icon-btn-danger"
                                title="Delete customer"
                                aria-label={`Delete ${c.name}`}
                                onClick={() => askDeleteCustomer(c)}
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
        )}
      </div>

      <CustomerModal
        open={custModal.open}
        customer={custModal.customer}
        onClose={() => setCustModal({ open: false, customer: null })}
        onSubmit={handleSaveCustomer}
      />
      <TransactionModal
        open={txnModal.open}
        lockedCustomerId={txnModal.lockedCustomerId}
        initial={txnModal.initial}
        isEdit={txnModal.isEdit}
        title={txnModal.title}
        onClose={() =>
          setTxnModal({ open: false, lockedCustomerId: null, initial: null, isEdit: false, title: null, txnId: null })
        }
        onSubmit={handleSaveTxn}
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
