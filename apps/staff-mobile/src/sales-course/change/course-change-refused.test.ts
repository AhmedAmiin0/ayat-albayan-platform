import { ApiError, t } from '@ab/mobile-kit';
import { bookFailure } from '@/booking';
import { SUN_17 } from '@/booking/testing/fixtures';

test('a course change refused: who to take off first, or both reasons without a name', () => {
  const textOf = (tie: object) =>
    bookFailure(new ApiError(409, { code: 'course_unattributed', ...tie }), '24', 'Asia/Riyadh');
  const named = t.lessons.shared.named
    .replaceAll('{student}', 'ليان')
    .replace('{when}', 'الأحد 4 أكتوبر 17:00');
  expect(textOf({ student: 'ليان', startsAt: SUN_17 })).toEqual({ kind: 'error', text: named });
  const plain = { kind: 'error', text: t.booking.error.course_unattributed };
  expect(textOf({})).toEqual(plain);
});
