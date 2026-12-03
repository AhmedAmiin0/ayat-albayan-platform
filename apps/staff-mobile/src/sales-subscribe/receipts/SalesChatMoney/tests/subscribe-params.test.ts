import { salesFamilyStudent } from '@ab/shared/testing';
import { subscribeParams } from '@/sales-subscribe/receipts/SalesChatMoney/subscribe-params';

const PHONE = '+201000000000';

test('nothing due subscribes anew', () => {
  const s = salesFamilyStudent({ renew_due: false });
  expect(subscribeParams(PHONE, [s])).toEqual({ phone: PHONE });
});

test('one due student renews that student, in the family time zone', () => {
  const s = salesFamilyStudent({ id: 's1', renew_due: true });
  expect(subscribeParams(PHONE, [s], 'Africa/Cairo')).toEqual({
    phone: PHONE,
    renew: '1',
    studentId: 's1',
    tz: 'Africa/Cairo',
  });
});

test('two due students renew without picking one', () => {
  const a = salesFamilyStudent({ id: 'a', renew_due: true });
  const b = salesFamilyStudent({ id: 'b', renew_due: true });
  expect(subscribeParams(PHONE, [a, b], null)).toEqual({ phone: PHONE, renew: '1' });
});
