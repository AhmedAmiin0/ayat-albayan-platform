import { cancelBody, lessonsLine } from '@/payments/components/CancelPackage/cancel-body';

test('the body has the trimmed reason and the count; neither when absent', () => {
  expect(cancelBody({ reason: ' خطأ ', booked: 8 })).toEqual({ reason: 'خطأ', lessons: 8 });
  expect(cancelBody({ reason: '  ', booked: 0 })).toEqual({ lessons: 0 });
  expect(cancelBody({ reason: '', booked: undefined })).toEqual({});
});

test('the lessons line only when some are booked', () => {
  expect(lessonsLine(8)).toContain('8');
  expect(lessonsLine(0)).toBeNull();
  expect(lessonsLine(undefined)).toBeNull();
});
