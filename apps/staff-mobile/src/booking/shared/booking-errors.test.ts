import { ApiError, t } from '@ab/mobile-kit';
import { bookFailure, isCodedRefusal } from './booking-errors';
import { SUN_17 } from '@/booking/testing/fixtures';

const END = '2026-10-04T14:45:00.000Z';

test('409 conflict: one Arabic line per clash on the Riyadh clock; junk entries dropped', () => {
  const error = new ApiError(409, {
    code: 'conflict',
    message: 'conflict',
    conflicts: [
      { kind: 'teacher_busy', startsAt: SUN_17, endsAt: END, lessonId: 'l1' },
      { kind: 'time_off', startsAt: SUN_17, endsAt: END },
      { kind: 'made_up', startsAt: SUN_17 },
      'nonsense',
    ],
  });
  expect(bookFailure(error, '24', 'Asia/Riyadh')).toEqual({
    kind: 'conflict',
    lines: [
      'المعلم/ة مشغول/ة بحلقة أخرى في هذا الموعد (الأحد 4 أكتوبر 17:00)',
      'المعلم/ة في إجازة في هذا الموعد (الأحد 4 أكتوبر 17:00)',
    ],
  });
});

test('409 duplicate_student: the similar-named children on file', () => {
  const error = new ApiError(409, {
    code: 'duplicate_student',
    message: 'duplicate_student',
    guardian_id: 'g1',
    candidates: [
      { id: 's1', name: 'يوسف', code: 'AB-0100', status: 'active' },
      { id: 's2', name: 'يوسف علي' },
      { id: 3 },
    ],
  });
  expect(bookFailure(error, '24', 'Asia/Riyadh')).toEqual({
    kind: 'duplicate',
    candidates: [
      { id: 's1', name: 'يوسف', code: 'AB-0100' },
      { id: 's2', name: 'يوسف علي', code: null },
    ],
  });
});

test('no answer at all: offline, and the retry will not book twice', () => {
  expect(bookFailure(new TypeError('Network request failed'), '24', 'Asia/Riyadh')).toEqual({
    kind: 'error',
    text: t.booking.mobile.offline,
  });
});

test('a refused or missing invoice sends the admin back to «الفاتورة» with its own line', () => {
  for (const [status, code] of [[400, 'invoice_required'], [400, 'invoice_path'], [400, 'invoice_message'], [410, 'media_expired'], [413, 'invoice_too_large']] as const) {
    expect(bookFailure(new ApiError(status, { code }), '24', 'Asia/Riyadh')).toEqual({
      kind: 'invoice',
      text: t.booking.error[code],
    });
  }
});

test('a makeup the API refuses says why, wherever the status', () => {
  expect(bookFailure(new ApiError(409, { code: 'makeup_not_eligible' }), '24', 'Asia/Riyadh')).toEqual({
    kind: 'error',
    text: t.booking.error.makeup_not_eligible,
  });
  expect(bookFailure(new ApiError(409, { code: 'makeup_exists' }), '24', 'Asia/Riyadh')).toEqual({
    kind: 'error',
    text: t.booking.error.makeup_exists,
  });
});

test('a salesperson’s registration the API scopes out says why (not her lead, not her family)', () => {
  for (const code of ['not_your_lead', 'not_your_family'] as const) {
    expect(bookFailure(new ApiError(403, { code }), '24', 'Asia/Riyadh')).toEqual({ kind: 'error', text: t.booking.error[code] });
  }
});

test('the lesson, scope and girls’ teacher codes are coded refusals with their own line', () => {
  const girls = new ApiError(409, { code: 'gender_rule', message: 'x' });
  const refused = { kind: 'error', text: t.genderRule.refused };
  expect(bookFailure(girls, '24', 'Asia/Riyadh')).toEqual(refused);
  expect(isCodedRefusal(girls)).toBe(true);
  const pastError = new ApiError(422, { code: 'date_in_past', message: 'x' });
  expect(bookFailure(pastError, '24', 'Asia/Riyadh')).toEqual({ kind: 'error', text: t.lessons.error.date_in_past });
  expect(isCodedRefusal(pastError)).toBe(true);
  const scopeError = new ApiError(403, { code: 'not_your_student', message: 'x' });
  expect(bookFailure(scopeError, '24', 'Asia/Riyadh')).toEqual({ kind: 'error', text: t.booking.error.not_your_student });
  expect(isCodedRefusal(scopeError)).toBe(true);
});

test('anything else is the generic error', () => {
  const generic = { kind: 'error', text: t.common.error };
  expect(bookFailure(new ApiError(500, null), '24', 'Asia/Riyadh')).toEqual(generic);
  expect(bookFailure(new ApiError(404, { code: 'lead_not_found' }), '24', 'Asia/Riyadh')).toEqual(generic);
  expect(bookFailure(new ApiError(409, { code: 'duplicate_student', candidates: [] }), '24', 'Asia/Riyadh')).toEqual(
    generic,
  );
  expect(bookFailure(new Error('booking_incomplete'), '24', 'Asia/Riyadh')).toEqual(generic);
});

test('a coded refusal (a guard) is told apart from a failure to retry', () => {
  expect(isCodedRefusal(new ApiError(409, { code: 'course_exists', message: 'x' }))).toBe(true);
  expect(isCodedRefusal(new ApiError(422, { code: 'days_count_mismatch', message: 'x' }))).toBe(true);
  expect(isCodedRefusal(new ApiError(500, { code: 'internal', message: 'x' }))).toBe(false);
  expect(isCodedRefusal(new ApiError(409, { code: 'conflict', conflicts: [] }))).toBe(false);
  expect(isCodedRefusal(new TypeError('Network request failed'))).toBe(false);
});

test('a package start moved by another write (409 start_date_changed) has its own line', () => {
  const error = new ApiError(409, { code: 'start_date_changed', message: 'x' });
  const text = t.booking.error.start_date_changed;
  expect(text).not.toBe(t.booking.error.course_changed);
  expect(bookFailure(error, '24', 'Asia/Riyadh')).toEqual({ kind: 'error', text });
});

test('the course and its change refusals are coded, each with its booking.error line', () => {
  const codes = ['starts_at_mismatch', 'starts_before_course', 'starts_before_subscription', 'no_change', 'course_changed', 'course_exists'] as const;
  for (const code of codes) {
    const error = new ApiError(code === 'course_changed' || code === 'course_exists' ? 409 : 400, { code, message: 'x' });
    expect(bookFailure(error, '24', 'Asia/Riyadh')).toEqual({ kind: 'error', text: t.booking.error[code] });
    expect(isCodedRefusal(error)).toBe(true);
  }
});

test('a family invoice refusal is a plain line: it is fixed on the review, not the invoice step', () => {
  const codes = ['invoice_family', 'invoice_family_missing', 'invoice_family_twice'] as const;
  for (const code of codes) {
    const error = new ApiError(400, { code, message: code });
    expect(bookFailure(error, '24', 'Asia/Riyadh')).toEqual({ kind: 'error', text: t.booking.error[code] });
    expect(isCodedRefusal(error)).toBe(true);
  }
});

test('another family’s refused file names that family: fixed beside its receipt, not the first', () => {
  const studentId = 'a1000000-0000-4000-8000-000000000001';
  const codes = [[400, 'invoice_path'], [410, 'media_expired'], [413, 'invoice_too_large']] as const;
  for (const [status, code] of codes) {
    const error = new ApiError(status, { code, message: code, studentId });
    const text = t.booking.error[code];
    expect(bookFailure(error, '24', 'Asia/Riyadh')).toEqual({ kind: 'familyInvoice', studentId, text });
  }
});

test('a refusal whose studentId is no id is the first family’s, as before', () => {
  const error = new ApiError(400, { code: 'invoice_path', message: 'x', studentId: 7 });
  const text = t.booking.error.invoice_path;
  expect(bookFailure(error, '24', 'Asia/Riyadh')).toEqual({ kind: 'invoice', text });
});
