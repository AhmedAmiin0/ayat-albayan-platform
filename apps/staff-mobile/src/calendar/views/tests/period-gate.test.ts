import { gateOf } from '@/calendar/views/PeriodGate/period-gate.helpers';

test('saved data shows even when the last read failed (offline)', () => {
  expect(gateOf({ data: [], isError: true })).toBe('ready');
});

test('a failed first read is an error; a first read on its way loads', () => {
  expect(gateOf({ data: undefined, isError: true })).toBe('error');
  expect(gateOf({ data: undefined, isError: false })).toBe('loading');
});

test('the last period kept while the next one loads is not shown as the next one (no false «no lessons»)', () => {
  expect(gateOf({ data: [], isError: false, isPlaceholderData: true })).toBe('loading');
  expect(gateOf({ data: [], isError: true, isPlaceholderData: true })).toBe('error');
});
