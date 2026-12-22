import { t } from '@ab/mobile-kit';
import { summaryLines } from '@/inbox/leads/crm/contacts/ImportScreen/import-summary';

const I = t.crm.contacts.phone.import;
const SUMMARY = {
  rows: 5,
  created: 1,
  existing: 2,
  skipped: 0,
  invalid: 1,
  repeated: 0,
  no_phone: 1,
};

const labels = (rule: string) => summaryLines(SUMMARY, rule).map((l) => l.label);

test('the rows with no number are counted with what they lose', () => {
  expect(summaryLines(SUMMARY, 'fill')).toContainEqual({
    key: 'no_phone',
    label: I.summary.no_phone,
    n: '1',
  });
  expect(summaryLines({ ...SUMMARY, no_phone: 0 }, 'fill').map((l) => l.key)).not.toContain(
    'no_phone',
  );
});

test('the people already there say what the rule does to them', () => {
  expect(labels('fill')).toContain(I.existingBy.fill);
  expect(labels('replace')).toContain(I.existingBy.replace);
  expect(labels('skip')).toContain(I.existingBy.skip);
  expect(labels('fill')).not.toContain(I.summary.existing);
});

test('no summary yet: no lines', () => {
  expect(summaryLines(null, 'fill')).toEqual([]);
});
