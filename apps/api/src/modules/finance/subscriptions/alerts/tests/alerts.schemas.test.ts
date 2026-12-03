import { describe, expect, it } from 'vitest';
import { raisedRows } from '@/modules/finance/subscriptions/alerts/alerts.schemas';

describe('raisedRows: whether an idempotent task insert wrote a row', () => {
  it('a returned row means the task is new', () => {
    expect(raisedRows.parse([{ id: 'task-1' }])).toBe(true);
  });

  it('no row, or no data at all, means the task already existed', () => {
    expect(raisedRows.parse([])).toBe(false);
    expect(raisedRows.parse(null)).toBe(false);
  });
});
