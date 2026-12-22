import { CRM_BULK_MAX } from '@ab/shared';
import { ID, rowOf } from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';
import {
  allShownPicked,
  atCap,
  shownToggled,
  toggled,
} from '@/inbox/leads/crm/contacts/ContactsScreen/selection/selection';

const rows = (from: number, n: number) =>
  Array.from({ length: n }, (_, i) => rowOf({ id: ID(from + i) }));

test('a row goes in and out; never past the cap', () => {
  const a = rowOf({ id: ID(1) });
  expect(toggled([], a)).toEqual([a]);
  expect(toggled([a], a)).toEqual([]);
  const full = rows(100, CRM_BULK_MAX);
  expect(toggled(full, a)).toBe(full);
  expect(atCap(full)).toBe(true);
});

test('select shown adds only the rows on screen, keeping earlier picks', () => {
  const earlier = rows(1, 2);
  const shown = rows(3, 3);
  const next = shownToggled(earlier, shown);
  expect(next.map((r) => r.id)).toEqual([ID(1), ID(2), ID(3), ID(4), ID(5)]);
  expect(allShownPicked(next, shown)).toBe(true);
});

test('with every shown row picked, it takes out only those', () => {
  const earlier = rows(1, 2);
  const shown = rows(3, 2);
  expect(shownToggled([...earlier, ...shown], shown)).toEqual(earlier);
  expect(allShownPicked(earlier, [])).toBe(false);
});

test('select shown stops at the cap', () => {
  const next = shownToggled(rows(1, CRM_BULK_MAX - 1), rows(500, 5));
  expect(next).toHaveLength(CRM_BULK_MAX);
});
