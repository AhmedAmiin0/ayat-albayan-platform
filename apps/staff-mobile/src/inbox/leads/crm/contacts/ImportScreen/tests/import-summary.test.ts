import { t } from '@ab/mobile-kit';
import { existingWord, summaryLines } from '@/inbox/leads/crm/contacts/ImportScreen/import-summary';

const I = t.crm.contacts.phone.import;
const SUMMARY = {
  rows: 4,
  created: 1,
  existing: 2,
  skipped: 0,
  invalid: 1,
  repeated: 0,
  no_phone: 1,
};

const labels = (existing: string) => summaryLines(SUMMARY, existing).map((l) => l.label);

test('the rows with no number are counted with what they lose', () => {
  expect(summaryLines(SUMMARY, I.existingBy.fill)).toContainEqual({
    key: 'no_phone',
    label: I.summary.no_phone,
    n: '1',
  });
  expect(
    summaryLines({ ...SUMMARY, no_phone: 0 }, I.existingBy.fill).map((l) => l.key),
  ).not.toContain('no_phone');
});

test('the people already there say what the rule does to them', () => {
  expect(labels(existingWord(I.existingBy, 'fill'))).toContain(I.existingBy.fill);
  expect(labels(existingWord(I.existingBy, 'replace'))).toContain(I.existingBy.replace);
  expect(labels(existingWord(I.existingBy, 'skip'))).toContain(I.existingBy.skip);
  expect(labels(I.existingBy.fill)).not.toContain(I.summary.existing);
});

test('the report says what the rule did; an unknown rule reads as fill', () => {
  expect(existingWord(I.existingDone, 'replace')).toBe(I.existingDone.replace);
  expect(existingWord(I.existingDone, 'skip')).toBe(I.existingDone.skip);
  expect(existingWord(I.existingDone, 'other')).toBe(I.existingDone.fill);
});

test('no summary yet: no lines', () => {
  expect(summaryLines(null, I.existingBy.fill)).toEqual([]);
});
