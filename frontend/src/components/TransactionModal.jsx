import { useEffect, useState } from 'react';
import { CloseIcon } from './Icons.jsx';
import { PAYMENT_MODES } from '../utils/format.js';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export default function TransactionModal({
  open,
  customers = [],
  lockedCustomerId = null,
  initial = null, // When editing: existing txn; when settling: { type, amount, description, paymentMode }
  isEdit = false,
  title = null,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    customerId: '',
    type: 'CREDIT',
    amount: '',
    paymentMode: 'CASH',
    description: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      customerId: String(lockedCustomerId ?? initial?.customerId ?? ''),
      type: initial?.type || 'CREDIT',
      amount: initial?.amount !== undefined && initial?.amount !== null ? String(initial.amount) : '',
      paymentMode: initial?.paymentMode !== undefined ? initial.paymentMode : 'CASH',
      description: initial?.description || '',
    });
    setError('');
    setSubmitting(false);
  }, [open, lockedCustomerId, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const showCustomerSelect = !lockedCustomerId;
  const heading = title || (isEdit ? 'Edit Transaction' : 'Record Transaction');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cid = parseInt(form.customerId, 10);
    if (!cid) {
      setError('Please select a customer.');
      return;
    }
    const amt = parseFloat(form.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        customerId: cid,
        type: form.type,
        amount: Math.round(amt * 100) / 100,
        paymentMode: form.paymentMode,
        description: form.description.trim(),
      });
    } catch (err) {
      setError(err.message || 'Could not save transaction.');
      setSubmitting(false);
    }
  };

  const addQuickAmount = (delta) => {
    const current = parseFloat(form.amount);
    const next = (Number.isFinite(current) && current > 0 ? current : 0) + delta;
    setForm({ ...form, amount: String(next) });
  };

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && !submitting && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="txn-modal-title">
        <div className="modal-head">
          <span id="txn-modal-title">{heading}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <CloseIcon size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert alert-err">{error}</div>}

            {showCustomerSelect && (
              <div className="form-group">
                <label className="form-label" htmlFor="txn-customer">Customer *</label>
                <select
                  id="txn-customer"
                  className="form-input"
                  value={form.customerId}
                  onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                >
                  <option value="">Select Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}{c.phone ? ` (${c.phone})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Transaction Type</label>
              <div className="type-tabs" role="radiogroup" aria-label="Transaction type">
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.type === 'CREDIT'}
                  className={`type-tab ${form.type === 'CREDIT' ? 'sel-cr' : ''}`}
                  onClick={() => setForm({ ...form, type: 'CREDIT' })}
                >
                  Credit (Udhaar)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.type === 'DEBIT'}
                  className={`type-tab ${form.type === 'DEBIT' ? 'sel-dr' : ''}`}
                  onClick={() => setForm({ ...form, type: 'DEBIT' })}
                >
                  Debit (Jamah)
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="txn-amount">Amount (₹) *</label>
              <input
                id="txn-amount"
                className="form-input tabular"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                autoFocus={!showCustomerSelect}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
              {!isEdit && (
                <div className="quick-chips">
                  {QUICK_AMOUNTS.map((v) => (
                    <button
                      type="button"
                      key={v}
                      className="chip"
                      onClick={() => addQuickAmount(v)}
                    >
                      +₹{v.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="txn-mode">Payment Mode</label>
              <select
                id="txn-mode"
                className="form-input"
                value={form.paymentMode}
                onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m.value || 'empty'} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="txn-desc">Description</label>
              <input
                id="txn-desc"
                className="form-input"
                placeholder="e.g. Goods sold, UPI payment, Advance"
                maxLength={240}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : isEdit ? 'Update Entry' : 'Record Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
