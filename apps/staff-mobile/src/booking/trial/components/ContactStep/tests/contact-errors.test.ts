import { isMissing, shownPhoneProblem } from '@/booking/trial/components/ContactStep/contact-errors';

test('isMissing: a blank answer counts only after Next was pressed', () => {
  expect(isMissing('  ', false)).toBe(false);
  expect(isMissing('  ', true)).toBe(true);
  expect(isMissing('name', true)).toBe(false);
});

test('shownPhoneProblem: an empty number waits for Next, a typed one is checked at once', () => {
  expect(shownPhoneProblem('', false)).toBeNull();
  expect(shownPhoneProblem(' ', true)).toBe('empty');
  expect(shownPhoneProblem('abc', false)).toBe('not_a_number');
  expect(shownPhoneProblem('٠٥٥٢١٤٧٧٣٠', false)).toBeNull();
});
