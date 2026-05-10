// All API calls to Java Spring Boot backend (localhost:8080)
const BASE = '/api';

async function req(url, options = {}) {
  const res = await fetch(BASE + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  return data;
}

// ── Customers ─────────────────────────────────────────────
export const getCustomers    = ()       => req('/customers');
export const getCustomer     = (id)     => req(`/customers/${id}`);
export const addCustomer     = (body)   => req('/customers', { method:'POST', body: JSON.stringify(body) });
export const deleteCustomer  = (id)     => req(`/customers/${id}`, { method:'DELETE' });
export const searchCustomers = (q)      => req(`/customers/search?q=${encodeURIComponent(q)}`);
export const getCustomerLedger = (id)   => req(`/customers/${id}/ledger`);

// ── Transactions ──────────────────────────────────────────
export const getTransactions  = ()      => req('/transactions');
export const addTransaction   = (body)  => req('/transactions', { method:'POST', body: JSON.stringify(body) });

// ── Summary ───────────────────────────────────────────────
export const getSummary       = ()      => req('/summary');
