/**
 * Expiration Status Engine & Date Helpers
 * Statuses: 'EXPIRED' | 'EXPIRING_SOON' | 'VALID'
 */

export const EXPIRY_STATUS = {
  EXPIRED: 'EXPIRED',
  EXPIRING_SOON: 'EXPIRING_SOON',
  VALID: 'VALID',
};

export const QUICK_DATE_CHIPS = [
  { label: '+3 Days', days: 3 },
  { label: '+1 Week', days: 7 },
  { label: '+2 Weeks', days: 14 },
  { label: '+1 Month', days: 30 },
  { label: '+3 Months', days: 90 },
  { label: '+6 Months', days: 180 },
];

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 */
export function toDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Validates strict YYYY-MM-DD calendar dates (guards against invalid months/days like 2026-02-31).
 */
export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(year, month - 1, day);
  return (
    check.getFullYear() === year &&
    check.getMonth() === month - 1 &&
    check.getDate() === day
  );
}

/**
 * Parses YYYY-MM-DD as a local midnight Date (avoids UTC timezone rollover bugs).
 */
export function parseLocalDate(dateStr) {
  if (!dateStr) return new Date();
  const base = String(dateStr).split('T')[0];
  if (!isValidDateString(base)) return new Date();
  const [y, m, d] = base.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

/**
 * Returns YYYY-MM-DD offset by `days` from today (or a base date).
 */
export function addDaysToDate(days, baseDate = new Date()) {
  const d = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + days
  );
  return toDateString(d);
}

/**
 * Whole calendar days remaining until expiryDate (negative if already expired).
 */
export function getDaysRemaining(expiryDateStr) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expiry = parseLocalDate(expiryDateStr);
  const diffMs = expiry.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Computes expiration status based on item's alert_days_before (default 7).
 */
export function getExpiryStatus(expiryDateStr, alertDaysBefore = 7) {
  const daysLeft = getDaysRemaining(expiryDateStr);
  if (daysLeft < 0) return EXPIRY_STATUS.EXPIRED;
  if (daysLeft <= alertDaysBefore) return EXPIRY_STATUS.EXPIRING_SOON;
  return EXPIRY_STATUS.VALID;
}

/**
 * Human-readable relative expiry string (e.g. "Expired 2d ago", "Today", "In 4 days").
 */
export function formatRelativeExpiry(expiryDateStr) {
  const days = getDaysRemaining(expiryDateStr);
  if (days < -1) return `Expired ${Math.abs(days)}d ago`;
  if (days === -1) return 'Expired yesterday';
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires tomorrow';
  if (days <= 30) return `In ${days} days`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'In ~1 month' : `In ~${months} months`;
}

/**
 * Formats YYYY-MM-DD according to user's preferred date format.
 * Supported formats: 'MMM DD, YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD'
 */
export function formatDisplayDate(expiryDateStr, format = 'MMM DD, YYYY') {
  if (!expiryDateStr) return '';
  const date = parseLocalDate(expiryDateStr);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');

  if (format === 'DD/MM/YYYY') return `${dd}/${mm}/${yyyy}`;
  if (format === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${dd}, ${yyyy}`;
}
