import { ApiError } from '@ab/mobile-kit';
import { reportErrorText } from '@/teacher/report/hooks/api';
import {
  formErrorText,
  isTitled,
  shownForm,
} from '@/teacher/report/screens/ReportFormScreen/report-form-screen.helpers';

test('shownForm: hides a cached copy until this open has asked the API', () => {
  const read = { data: 'cached', isFetchedAfterMount: false, isError: false };
  expect(shownForm(read)).toBeUndefined();
  expect(shownForm({ ...read, isFetchedAfterMount: true })).toBe('cached');
  expect(shownForm({ ...read, isError: true })).toBe('cached');
});

test('isTitled: only a form with two or more entries', () => {
  expect(isTitled(undefined)).toBe(false);
  expect(isTitled({ entries: [1] })).toBe(false);
  expect(isTitled({ entries: [1, 2] })).toBe(true);
});

test('formErrorText: an API error gets its words; anything else the default', () => {
  expect(formErrorText(new Error('x'))).toBeUndefined();
  expect(formErrorText(undefined)).toBeUndefined();
  const conflict = new ApiError(409, { code: 'version_conflict' });
  expect(formErrorText(conflict)).toBe(reportErrorText(conflict));
});
