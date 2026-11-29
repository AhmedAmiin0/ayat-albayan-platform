import { scheduleLesson } from '@/sales/sales/testing/fixtures';

export const NOW = new Date('2026-10-01T13:20:00Z');

export const MINE = scheduleLesson({
  id: 'l2',
  starts_at: '2026-10-01T15:00:00.000Z',
  ends_at: '2026-10-01T15:45:00.000Z',
  status: 'scheduled',
  students: [{ id: 'st3', code: 'AB-0200', name: 'سلمى', mine: true }],
});
const student = (name: string) => [{ id: `s-${name}`, code: 'AB-0300', name, mine: true }];
export const LATER = scheduleLesson({
  id: 'l2',
  starts_at: '2026-10-01T15:00:00.000Z',
  ends_at: '2026-10-01T15:45:00.000Z',
  status: 'scheduled',
  students: student('سلمى'),
});
export const ENDED = {
  ...LATER,
  id: 'l0',
  starts_at: '2026-10-01T12:00:00.000Z',
  ends_at: '2026-10-01T12:45:00.000Z',
  students: student('ريم'),
};
export const HELD = { ...ENDED, id: 'l9', status: 'completed' as const, students: student('هند') };
