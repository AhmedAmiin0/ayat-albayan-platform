import { QueryClient } from '@tanstack/react-query';
import {
  expenseKeys,
  lessonKeys,
  meetingKeys,
  moneyKeys,
  notificationKeys,
  notifRuleKeys,
  paymentKeys,
} from '@/core/lib/keys';

it('keeps the key shapes the screens already cache under', () => {
  expect(meetingKeys.all).toEqual(['meetings']);
  expect(lessonKeys.all).toEqual(['lessons']);
  expect(notificationKeys.all).toEqual(['notifications']);
  expect(notifRuleKeys.all).toEqual(['admin', 'notifications']);
  expect(notifRuleKeys.catalogue(5)).toEqual(['admin', 'notifications', 5]);
  expect(paymentKeys.all).toEqual(['payments']);
  expect(paymentKeys.lists).toEqual(['payments', 'list']);
  expect(moneyKeys.moved).toEqual([
    ['payouts'],
    ['teacher-earnings'],
    ['dashboard'],
    ['payments'],
    ['receivables'],
  ]);
  expect(expenseKeys.added).toEqual([['expenses'], ['dashboard']]);
});

const staleAfter = async (keys: readonly (readonly unknown[])[], root: readonly unknown[]) => {
  const client = new QueryClient();
  keys.forEach((key) => client.setQueryData(key, 1));
  await client.invalidateQueries({ queryKey: root, refetchType: 'none' });
  return keys.filter((key) => client.getQueryState(key)?.isInvalidated);
};

it('refreshes the catalogue of every settings version after a rule toggle', async () => {
  const keys = [notifRuleKeys.catalogue(1), notifRuleKeys.catalogue(2)];
  const bell = [...notificationKeys.all, 'list'];
  expect(await staleAfter([...keys, bell], notifRuleKeys.all)).toEqual(keys);
});

it('refreshes the payment lists of a student, and not the receipt reads', async () => {
  const list = [...paymentKeys.lists, { studentId: 's1' }];
  const receipt = [...paymentKeys.all, 'p1', 'receipt'];
  expect(await staleAfter([list, receipt], paymentKeys.lists)).toEqual([list]);
});

it('refreshes every meeting read after a meeting write', async () => {
  const keys = [
    [...meetingKeys.all, 'list'],
    [...meetingKeys.all, 'invitee-options', 'a'],
  ];
  expect(await staleAfter([...keys, lessonKeys.all], meetingKeys.all)).toEqual(keys);
});
