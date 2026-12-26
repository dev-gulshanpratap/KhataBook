import { BRAND } from '../config/brand.js';

const inrStandard = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const inrDetailed = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount, { decimals = false, signed = false } = {}) {
  const num = Number(amount) || 0;
  const formatted = (decimals ? inrDetailed : inrStandard).format(Math.abs(num));
  if (!signed) return formatted;
  if (num > 0) return `+${formatted}`;
  if (num < 0) return `-${formatted}`;
  return formatted;
}

export function formatINRCompact(amount) {
  const num = Math.abs(Number(amount) || 0);
  if (num >= 1e7) return `₹${(num / 1e7).toFixed(1)}Cr`;
  if (num >= 1e5) return `₹${(num / 1e5).toFixed(1)}L`;
  if (num >= 1e3) return `₹${(num / 1e3).toFixed(1)}K`;
  return `₹${num.toFixed(0)}`;
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

const AVATAR_PALETTES = [
  { bg: '#DBEAFE', fg: '#1D4ED8' },
  { bg: '#DCFCE7', fg: '#15803D' },
  { bg: '#FEF3C7', fg: '#B45309' },
  { bg: '#FCE7F3', fg: '#BE185D' },
  { bg: '#E0E7FF', fg: '#4338CA' },
  { bg: '#CCFBF1', fg: '#0F766E' },
  { bg: '#FFEDD5', fg: '#C2410C' },
];

export function avatarColors(name = '') {
  let hash = 0;
  const s = String(name);
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

export const PAYMENT_MODES = [
  { value: '', label: 'Unspecified' },
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK', label: 'Bank Transfer' },
  { value: 'CARD', label: 'Card' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'OTHER', label: 'Other' },
];

export const PAYMENT_MODE_LABELS = Object.fromEntries(
  PAYMENT_MODES.map((m) => [m.value, m.label])
);

export function formatPaymentMode(mode) {
  const key = (mode || '').toUpperCase();
  if (!key || key === 'UNSPECIFIED') return 'Unspecified';
  return PAYMENT_MODE_LABELS[key] || key;
}

export function parseLedgerDate(dateStr) {
  if (!dateStr) return 0;
  const m = String(dateStr).trim().match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})$/);
  if (!m) return 0;
  const [, dd, mm, yyyy, hh, min] = m;
  return new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min)).getTime();
}

export function buildReminderText(customer, netBalance) {
  const name = customer?.name || 'Customer';
  const amt = formatINR(netBalance, { decimals: true });
  if (netBalance > 0) {
    return `Namaste ${name} ji, gentle reminder from ${BRAND.reminderSignOff}: aapka pending balance ${amt} hai. Kripya suvidhanusar payment kar dein. Dhanyavaad!`;
  }
  if (netBalance < 0) {
    return `Namaste ${name} ji, update from ${BRAND.reminderSignOff}: aapke account mein ${amt} ka credit/advance balance hai.`;
  }
  return `Namaste ${name} ji, aapka ${BRAND.reminderSignOff} account settled hai (₹0.00 balance). Dhanyavaad!`;
}

export function normalizeWhatsAppPhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppReminderUrl(customer, netBalance) {
  const phone = normalizeWhatsAppPhone(customer?.phone);
  const text = encodeURIComponent(buildReminderText(customer, netBalance));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}
