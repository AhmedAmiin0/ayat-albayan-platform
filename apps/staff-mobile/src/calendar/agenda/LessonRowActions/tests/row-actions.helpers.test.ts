import type { LessonView } from '@ab/schedule';
import { OVERVIEW } from '@/calendar/overview/overview-fixtures';
import { canDo, confirmVariant } from '@/calendar/agenda/LessonRowActions/row-actions.helpers';

const base = OVERVIEW.lessons.find((l) => l.id === 'l-pending');
const lesson = (patch: Partial<LessonView>): LessonView => {
  if (!base) throw new Error('fixture');
  return { ...base, ...patch };
};

test('canDo: the event must be offered by the API and allowed by the state machine', () => {
  const scheduled = lesson({ status: 'scheduled', allowed_events: ['reschedule'] });
  expect(canDo(scheduled, 'reschedule')).toBe(true);
  expect(canDo(scheduled, 'cancel_by_admin')).toBe(false);
  expect(canDo(lesson({ status: 'completed', allowed_events: ['reschedule'] }), 'reschedule')).toBe(false);
});

test('confirmVariant: confirm leads a scheduled lesson until its class opens', () => {
  expect(confirmVariant(lesson({ status: 'scheduled' }), false)).toBe('primary');
  expect(confirmVariant(lesson({ status: 'scheduled' }), true)).toBe('secondary');
  expect(confirmVariant(lesson({ status: 'confirmed' }), false)).toBe('secondary');
});
