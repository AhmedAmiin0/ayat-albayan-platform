import { t } from '@ab/mobile-kit';
import { huda } from '@/inbox/shared/fixtures';
import { assignItems, NONE } from './assign-items';

const people = [{ id: 'p1', name: 'سارة' }];

test('none comes first, then every sales person', () => {
  const items = assignItems({ ...huda, assigned_to: null }, people);
  expect(items).toEqual([
    { value: NONE, label: t.sales.assign.none },
    { value: 'p1', label: 'سارة' },
  ]);
});

test('a holder missing from the sales list keeps a pill by name', () => {
  const lead = { ...huda, assigned_to: 'gone', assigned_to_name: 'عمر' };
  expect(assignItems(lead, people).map((i) => i.value)).toEqual([NONE, 'gone', 'p1']);
});

test('a holder without a name shows the id', () => {
  const lead = { ...huda, assigned_to: 'gone', assigned_to_name: null };
  expect(assignItems(lead, []).map((i) => i.label)).toEqual([t.sales.assign.none, 'gone']);
});
