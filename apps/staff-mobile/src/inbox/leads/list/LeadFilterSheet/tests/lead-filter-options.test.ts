import { NO_ASSIGNEE } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import {
  ownerPills,
  sheetResultsLabel,
  sourcePills,
  withAssignee,
  withSort,
  withSource,
} from '@/inbox/leads/list/LeadFilterSheet/lead-filter-options';

test('the source pills start with «all» and list every source', () => {
  const pills = sourcePills();
  expect(pills[0]).toEqual({ value: '', label: t.leads.sourceAll });
  expect(pills.length).toBeGreaterThan(1);
});

test('the owner pills offer all, unassigned, then each person', () => {
  const pills = ownerPills([{ id: 'p1', name: 'Person' }]);
  expect(pills.map((p) => p.value)).toEqual(['', NO_ASSIGNEE, 'p1']);
});

test('a known source is kept and an unknown one clears the filter', () => {
  const [, first] = sourcePills();
  expect(withSource({}, first?.value ?? '').source).toBe(first?.value);
  expect(withSource({ assignee: 'p1' }, 'nope')).toEqual({ assignee: 'p1', source: undefined });
});

test('a sort value sets both the sort and its direction', () => {
  const next = withSort({ source: undefined }, 'created_at:desc');
  expect(next).toMatchObject({ sort: 'created_at', dir: 'desc' });
});

test('the results label shows the count, or «close» while it is unknown', () => {
  expect(sheetResultsLabel(undefined)).toBe(t.common.close);
  expect(sheetResultsLabel(3)).toBe(t.mobileLeads.showResults.replace('{n}', '3'));
});

test('an owner id filters by that owner and the empty pill clears it', () => {
  expect(withAssignee({}, 'p1').assignee).toBe('p1');
  expect(withAssignee({ assignee: 'p1' }, '').assignee).toBeUndefined();
});
