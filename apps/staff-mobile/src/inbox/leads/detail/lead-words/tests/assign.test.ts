import { t } from '@ab/mobile-kit';
import { assignAllResult } from '@/inbox/leads/detail/lead-words/lead-words';

test('some leads moved: their count', () => {
  expect(assignAllResult(3, 2)).toBe(t.sales.assign.assignedN.replace('{n}', '3'));
});

test('none moved and no salespeople: says there is no one to take them', () => {
  expect(assignAllResult(0, 0)).toBe(t.mobileLeads.assignNoOwners);
});

test('none moved with salespeople: nothing was left to assign', () => {
  expect(assignAllResult(0, 2)).toBe(t.mobileLeads.assignAllNone);
});
