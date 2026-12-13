import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPIRY_STATUS,
  addDaysToDate,
  formatDisplayDate,
  formatRelativeExpiry,
  getDaysRemaining,
  getExpiryStatus,
  isValidDateString,
  parseLocalDate,
  toDateString,
} from '../src/utils/expiry.js';
import { generateId } from '../src/utils/id.js';

test('isValidDateString validates strict YYYY-MM-DD calendar dates', () => {
  assert.equal(isValidDateString('2026-12-13'), true);
  assert.equal(isValidDateString('2024-02-29'), true); // leap year
  assert.equal(isValidDateString('2026-02-29'), false); // non-leap year
  assert.equal(isValidDateString('2026-13-01'), false);
  assert.equal(isValidDateString('12/13/2026'), false);
  assert.equal(isValidDateString(''), false);
});

test('parseLocalDate preserves exact local calendar day without UTC rollover', () => {
  const parsed = parseLocalDate('2026-12-13');
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 11);
  assert.equal(parsed.getDate(), 13);
  assert.equal(toDateString(parsed), '2026-12-13');
});

test('getExpiryStatus classifies EXPIRED, EXPIRING_SOON, and VALID across boundaries', () => {
  const yesterday = addDaysToDate(-1);
  const today = addDaysToDate(0);
  const in3Days = addDaysToDate(3);
  const in7Days = addDaysToDate(7);
  const in8Days = addDaysToDate(8);

  assert.equal(getExpiryStatus(yesterday, 7), EXPIRY_STATUS.EXPIRED);
  assert.equal(getExpiryStatus(today, 7), EXPIRY_STATUS.EXPIRING_SOON);
  assert.equal(getExpiryStatus(in3Days, 7), EXPIRY_STATUS.EXPIRING_SOON);
  assert.equal(getExpiryStatus(in7Days, 7), EXPIRY_STATUS.EXPIRING_SOON);
  assert.equal(getExpiryStatus(in8Days, 7), EXPIRY_STATUS.VALID);

  // Custom per-item alert threshold (e.g. 3 days)
  assert.equal(getExpiryStatus(in3Days, 3), EXPIRY_STATUS.EXPIRING_SOON);
  assert.equal(getExpiryStatus(addDaysToDate(4), 3), EXPIRY_STATUS.VALID);
});

test('getDaysRemaining and formatRelativeExpiry produce accurate countdowns', () => {
  assert.equal(getDaysRemaining(addDaysToDate(0)), 0);
  assert.equal(getDaysRemaining(addDaysToDate(-2)), -2);
  assert.equal(getDaysRemaining(addDaysToDate(5)), 5);

  assert.equal(formatRelativeExpiry(addDaysToDate(-2)), 'Expired 2d ago');
  assert.equal(formatRelativeExpiry(addDaysToDate(-1)), 'Expired yesterday');
  assert.equal(formatRelativeExpiry(addDaysToDate(0)), 'Expires today');
  assert.equal(formatRelativeExpiry(addDaysToDate(1)), 'Expires tomorrow');
  assert.equal(formatRelativeExpiry(addDaysToDate(5)), 'In 5 days');
});

test('formatDisplayDate supports MMM DD, YYYY, DD/MM/YYYY, and YYYY-MM-DD', () => {
  assert.equal(formatDisplayDate('2026-12-13', 'MMM DD, YYYY'), 'Dec 13, 2026');
  assert.equal(formatDisplayDate('2026-12-13', 'DD/MM/YYYY'), '13/12/2026');
  assert.equal(formatDisplayDate('2026-12-13', 'YYYY-MM-DD'), '2026-12-13');
});

test('separate batches with same barcode track independent expiry statuses', () => {
  const sharedProductId = `prod-${generateId()}`;
  const batchEarly = {
    id: `item-${generateId()}`,
    product_id: sharedProductId,
    expiry_date: addDaysToDate(2),
    quantity: 1,
  };
  const batchLater = {
    id: `item-${generateId()}`,
    product_id: sharedProductId,
    expiry_date: addDaysToDate(25),
    quantity: 2,
  };

  assert.notEqual(batchEarly.id, batchLater.id);
  assert.equal(batchEarly.product_id, batchLater.product_id);
  assert.equal(getExpiryStatus(batchEarly.expiry_date, 7), EXPIRY_STATUS.EXPIRING_SOON);
  assert.equal(getExpiryStatus(batchLater.expiry_date, 7), EXPIRY_STATUS.VALID);
});
