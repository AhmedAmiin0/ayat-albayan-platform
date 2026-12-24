import { gateOf } from '@/calendar/views/PeriodGate/period-gate.helpers';

test('saved data shows even when the last read failed (offline)', () => {
  expect(gateOf({ data: [], isError: true })).toBe('ready');
});

test('a failed first read is an error; a first read on its way loads', () => {
  expect(gateOf({ data: undefined, isError: true })).toBe('error');
  expect(gateOf({ data: undefined, isError: false })).toBe('loading');
});

test('the last period stays on screen while the next one loads (a step never blanks it)', () => {
  expect(gateOf({ data: [], isError: false, isPlaceholderData: true })).toBe('ready');
  expect(gateOf({ data: [], isError: true, isPlaceholderData: true })).toBe('ready');
});

test('a day that waits for its own answer never shows the last day as this one', () => {
  const kept = { data: [], isPlaceholderData: true };
  expect(gateOf({ ...kept, isError: false }, { fresh: true })).toBe('loading');
  expect(gateOf({ ...kept, isError: true }, { fresh: true })).toBe('error');
  expect(gateOf({ data: [], isError: false }, { fresh: true })).toBe('ready');
});
