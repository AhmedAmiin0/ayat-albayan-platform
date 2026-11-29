import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { formatDate } from '@/features/sales/leads';
import {
  changeText,
  fill,
  status,
} from '@/features/sales/sales/subscriptions/HistoryEntryCard/history-text';

const h = t.sales.history;
const AT = '2026-03-01T10:00:00Z';

describe('history text', () => {
  it('names a known status and shows an unknown one as it is', () => {
    expect(status('active')).toBe(t.enums.subscriptionStatus.active);
    expect(status('later')).toBe('later');
  });

  it('shows a dash for no status', () => {
    expect(status(null)).toBe('—');
  });

  it('fills every placeholder and leaves the rest', () => {
    expect(fill('{a} and {b} {c}', { a: '1', b: '2' })).toBe('1 and 2 {c}');
  });

  it('writes a creation when the change has no from status', () => {
    const to = status('active');
    expect(changeText({ at: AT, from: null, to: 'active' })).toBe(
      `${formatDate(AT)} — ${fill(h.created, { to })}`,
    );
  });

  it('writes both statuses for a change', () => {
    const text = fill(h.changed, { from: status('active'), to: status('paused') });
    expect(changeText({ at: AT, from: 'active', to: 'paused' })).toBe(
      `${formatDate(AT)} — ${text}`,
    );
  });
});
