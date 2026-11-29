import { ApiError, t } from '@ab/mobile-kit';
import { afterFailure, savedLine } from './toggle-outcome';

const r = t.mobileNotificationRules;
const key = 'lesson_reminder';
const name = t.notificationCatalogue.entries[key].name;
const needsWord = new ApiError(428, { message: 'confirmation_required' });
const forbidden = new ApiError(403, {});

test('savedLine: the row name, on or off', () => {
  expect(savedLine(key, true)).toBe(r.savedOn.replace('{name}', name));
  expect(savedLine(key, false)).toBe(r.savedOff.replace('{name}', name));
});

test('afterFailure: an untyped save that needs the word opens the typed sheet, no error', () => {
  expect(afterFailure({ failure: needsWord, key, ask: null })).toEqual({
    ask: { key, kind: 'typed' },
    error: null,
  });
});

test('afterFailure: a wrong typed word keeps this row sheet open and shows the error', () => {
  const ask = { key, kind: 'typed' } as const;
  expect(afterFailure({ failure: needsWord, key, confirmText: 'x', ask })).toEqual({
    ask: 'keep',
    error: r.errors.confirmation_required,
  });
});

test('afterFailure: any other failure closes the question and shows the error', () => {
  expect(afterFailure({ failure: forbidden, key, ask: { key, kind: 'family' } })).toEqual({
    ask: null,
    error: r.errors.forbidden,
  });
  const other = { key: 'lesson_cancelled', kind: 'typed' } as const;
  expect(afterFailure({ failure: forbidden, key, ask: other }).ask).toBeNull();
});
