import { useEffect, useState } from 'react';
import { CloseIcon } from './Icons.jsx';

export default function CustomerModal({ open, customer = null, onClose, onSubmit }) {
  const isEdit = Boolean(customer);
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: customer?.name || '',
      phone: customer?.phone || '',
      address: customer?.address || '',
    });
    setError('');
    setSubmitting(false);
  }, [open, customer]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) {
      setError('Customer name is required.');
      return;
    }
    const cleanPhone = form.phone.trim();
    if (cleanPhone) {
      const digits = cleanPhone.replace(/\D/g, '');
      if (!/^[+0-9()\-\s]+$/.test(cleanPhone) || digits.length < 7 || digits.length > 15) {
        setError('Enter a valid phone number (7–15 digits) or leave blank.');
        return;
      }
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        name: cleanName,
        phone: cleanPhone,
        address: form.address.trim(),
      });
    } catch (err) {
      setError(err.message || 'Could not save customer.');
      setSubmitting(false);
    }
  };

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && !submitting && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="cust-modal-title">
        <div className="modal-head">
          <span id="cust-modal-title">{isEdit ? 'Edit Customer' : 'Add New Customer'}</span>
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
            <div className="form-group">
              <label className="form-label" htmlFor="cust-name">Full Name *</label>
              <input
                id="cust-name"
                className="form-input"
                placeholder="e.g. Ramesh Kumar"
                autoFocus
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cust-phone">Phone Number</label>
              <input
                id="cust-phone"
                className="form-input"
                type="tel"
                placeholder="e.g. 9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cust-address">Address</label>
              <input
                id="cust-address"
                className="form-input"
                placeholder="e.g. Varanasi, Uttar Pradesh"
                maxLength={180}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
