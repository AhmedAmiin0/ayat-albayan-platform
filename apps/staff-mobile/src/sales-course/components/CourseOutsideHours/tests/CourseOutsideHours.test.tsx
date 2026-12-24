import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Conflict } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { CourseOutsideHours } from '@/sales-course/components/CourseOutsideHours';

const at = { startsAt: '2026-10-09T06:00:00.000Z', endsAt: '2026-10-09T06:45:00.000Z' };
const hours: Conflict = { kind: 'outside_availability', ...at };
const busy: Conflict = { kind: 'teacher_busy', ...at };
const ask = { name: t.booking.bookOutsideHours };

test('only outside the teacher’s hours: the warning and «احجز رغم أنه خارج أوقات المعلم/ة»', async () => {
  const allow = jest.fn();
  await render(<CourseOutsideHours conflicts={[hours]} outside={{ on: false, allow }} />);
  expect(screen.getByText(t.booking.outsideHours)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', ask));
  expect(allow).toHaveBeenCalledTimes(1);
});

test('confirmed: the warning stays, the question goes', async () => {
  await render(<CourseOutsideHours conflicts={[]} outside={{ on: true, allow: jest.fn() }} />);
  expect(screen.getByText(t.booking.outsideHours)).toBeTruthy();
  expect(screen.queryByRole('button', ask)).toBeNull();
});

test('a real clash beside the hours, no clash, or the assistant: nothing to confirm', async () => {
  const outside = { on: false, allow: jest.fn() };
  const { rerender } = await render(
    <CourseOutsideHours conflicts={[hours, busy]} outside={outside} />,
  );
  expect(screen.queryByRole('button', ask)).toBeNull();
  await rerender(<CourseOutsideHours conflicts={[]} outside={outside} />);
  expect(screen.queryByText(t.booking.outsideHours)).toBeNull();
  await rerender(<CourseOutsideHours conflicts={[hours]} outside={undefined} />);
  expect(screen.queryByText(t.booking.outsideHours)).toBeNull();
});
