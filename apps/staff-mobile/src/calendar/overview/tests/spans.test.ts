import { joined } from '@/calendar/overview/spans';

const span = (from: string, to: string) => ({
  starts_at: `2026-01-01T${from}:00.000Z`,
  ends_at: `2026-01-01T${to}:00.000Z`,
});

test('touching and overlapping spans become one, in time order', () => {
  expect(joined([span('12:00', '13:00'), span('09:00', '10:00'), span('10:00', '11:00')])).toEqual([
    span('09:00', '11:00'),
    span('12:00', '13:00'),
  ]);
});

test('a span inside the one before keeps the longer end', () => {
  expect(joined([span('09:00', '12:00'), span('10:00', '11:00')])).toEqual([
    span('09:00', '12:00'),
  ]);
});

test('no spans give none', () => {
  expect(joined([])).toEqual([]);
});
