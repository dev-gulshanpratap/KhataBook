const BASE = '/api';

async function req(url, options = {}) {
  const res = await fetch(BASE + url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await res.json().catch(() => null) : await res.text().catch(() => '');

  if (!res.ok) {
    const message =
      (payload && typeof payload === 'object' && payload.message) ||
      `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '' && value !== 'ALL') {
      sp.set(key, String(value).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

async function downloadFile(url, fallbackFilename) {
  const res = await fetch(BASE + url);
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
  return filename;
}

// ── Health ────────────────────────────────────────────────
export const getHealth = () => req('/health');

// ── Customers ─────────────────────────────────────────────
export const getCustomers = () => req('/customers');
export const getCustomer = (id) => req(`/customers/${id}`);
export const addCustomer = (body) =>
  req('/customers', { method: 'POST', body: JSON.stringify(body) });
export const updateCustomer = (id, body) =>
  req(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(body) });
export const deleteCustomer = (id) =>
  req(`/customers/${id}`, { method: 'DELETE' });
export const searchCustomers = (q) =>
  req(`/customers/search?q=${encodeURIComponent(q)}`);
export const getCustomerLedger = (id) => req(`/customers/${id}/ledger`);

// ── Transactions ──────────────────────────────────────────
export const getTransactions = (filters) =>
  req(`/transactions${buildQuery(filters)}`);
export const addTransaction = (body) =>
  req('/transactions', { method: 'POST', body: JSON.stringify(body) });
export const updateTransaction = (id, body) =>
  req(`/transactions/${id}`, { method: 'PUT', body: JSON.stringify(body) });
export const deleteTransaction = (id) =>
  req(`/transactions/${id}`, { method: 'DELETE' });

// ── Summary ───────────────────────────────────────────────
export const getSummary = () => req('/summary');

// ── Exports & Backups ─────────────────────────────────────
export const downloadTransactionsCsv = (filters) =>
  downloadFile(`/export/transactions.csv${buildQuery(filters)}`, 'transactions.csv');
export const downloadSummaryCsv = () =>
  downloadFile('/export/summary.csv', 'balance-sheet.csv');
export const downloadCustomerLedgerCsv = (customerId, customerName = '') => {
  const safeName = customerName
    ? customerName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : `customer-${customerId}`;
  return downloadFile(`/export/customers/${customerId}/ledger.csv`, `${safeName}-ledger.csv`);
};
export const downloadBackupJson = () =>
  downloadFile('/backup', 'ledger-backup.json');
