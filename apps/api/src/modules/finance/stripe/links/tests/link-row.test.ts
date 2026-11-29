import { describe, expect, it } from 'vitest';
import { toLinkInsert } from '@/modules/finance/stripe/links/link-row';

const input = { studentId: 'st-1', amount: 250, clientRequestId: 'req-1' };
const sub: Parameters<typeof toLinkInsert>[1] = {
  id: 'sub-2',
  package: '8',
  lessons_total: 8,
  duration: 30,
  currency: 'USD',
};

describe('toLinkInsert', () => {
  it('a student with no other priced package gets a new link', () => {
    const row = toLinkInsert(input, sub, { priced: [], reference: 290, userId: 'u-1' });
    expect(row).toMatchObject({
      student_id: 'st-1',
      subscription_id: 'sub-2',
      kind: 'new',
      package: '8',
      lessons: 8,
      duration: 30,
      amount: 250,
      reference_price: 290,
      currency: 'USD',
      created_by: 'u-1',
      client_request_id: 'req-1',
    });
    expect(row.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('a replayed orphan package alone still counts as new', () => {
    const row = toLinkInsert(input, sub, { priced: ['sub-2'], reference: 290, userId: 'u-1' });
    expect(row.kind).toBe('new');
  });

  it('another priced package makes it a renewal', () => {
    const row = toLinkInsert(input, sub, { priced: ['sub-1'], reference: 290, userId: 'u-1' });
    expect(row.kind).toBe('renewal');
  });
});
