import { describe, expect, it } from 'vitest';
import { salesPackageCancelRoutes as routes } from '../package-cancel.routes';

const ID = '11111111-1111-4111-8111-111111111111';
const ACCESS = [['subscriptions.stop'], ['sales']];
const CHECK = [['subscriptions.stop', 'subscriptions.write', 'self.sales_money'], ['sales']];

describe('salesPackageCancelRoutes', () => {
  it('keeps the paths and tags; the check is open to every role that may cancel, the POST is not', () => {
    const rows = Object.values(routes).map((r) => [r.method, r.path, r.permissions, r.tags]);
    expect(rows).toEqual([
      ['GET', '/sales/packages/:id/cancel', ...CHECK],
      ['POST', '/sales/packages/:id/cancel', ...ACCESS],
    ]);
  });

  it('takes the subscription uuid', () => {
    expect(routes.check.params.safeParse({ id: 'nope' }).success).toBe(false);
    expect(routes.cancel.params.parse({ id: ID })).toEqual({ id: ID });
  });

  it('reads an absent or null body as no reason, and refuses an unknown key', () => {
    expect(routes.cancel.body.parse(undefined)).toEqual({});
    expect(routes.cancel.body.parse(null)).toEqual({});
    expect(routes.cancel.body.parse({ reason: ' late ' })).toEqual({ reason: 'late' });
    expect(routes.cancel.body.safeParse({ refund: true }).success).toBe(false);
  });

  it('answers the block or null, and the cancelled package without a price', () => {
    const check = routes.check.response.parse({ subscriptionId: ID, block: null, lessons: 8 });
    expect([check.block, check.lessons]).toEqual([null, 8]);
    expect(routes.check.response.safeParse({ subscriptionId: ID, block: 'other' }).success).toBe(
      false,
    );
    const done = { id: ID, status: 'cancelled', cancelledLessons: 8 };
    expect(routes.cancel.response.parse(done)).toEqual(done);
  });
});
