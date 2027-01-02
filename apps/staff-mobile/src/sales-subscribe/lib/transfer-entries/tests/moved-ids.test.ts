import { movedIds, offeredAnew } from '@/sales-subscribe/lib/transfer-entries';
import { draftFor } from '@/sales-subscribe/lib/transfer-form';
import { openSub, PHONE } from '@/sales-subscribe/testing/fixtures';

const sub = openSub();
const brother = openSub({ id: 'sub-2' });
const draft = { ...draftFor(sub), note: 'من الأب' };
const input = {
  subscriptionId: sub.id,
  amount: 180,
  currency: 'SAR',
  paidAt: '',
  note: null,
  attachments: [],
  phone: PHONE,
};
const failed = (id: string, paid: number) => ({
  data: undefined,
  status: 'error' as const,
  variables: { ...input, entry: { sub: openSub({ paid }), draft, clientRequestId: id } },
});
const repeated = { ...failed('second', 80), status: 'pending' as const };

test('without an answer and perhaps counted: a try on another paid sum than the list has', () => {
  const list = [openSub({ paid: 80 }), brother];
  const saves = [failed('first', 0), failed('first', 80), failed('third', 80)];
  expect(movedIds(saves, list)).toEqual(['first']);
  expect(movedIds(saves, [brother])).toEqual([]);
  expect(movedIds([], list)).toEqual([]);
});

test('on its way once more: nobody can tell yet', () => {
  const list = [openSub({ paid: 80 })];
  expect(movedIds([failed('second', 0), repeated], list)).toEqual([]);
  expect(movedIds([{ ...repeated, status: 'success' as const }], list)).toEqual([]);
});

test('such a one keeps its id, and the form offers what is still due', () => {
  const { variables } = failed('first', 0);
  const entry = { ...variables.entry, draft: null };
  expect(offeredAnew(variables, ['first'])).toEqual({ ...variables, entry });
  expect(offeredAnew(variables, ['other'])).toBe(variables);
});
