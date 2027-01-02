import type { ExamTap } from '../exam';

let made = 0;

const nextId = (): string => {
  made += 1;
  return `00000000-0000-4000-8000-${String(made).padStart(12, '0')}`;
};

/** One live mistake of the base scheme in the first place, unless a test changes it. */
export const aTap = (over: Partial<ExamTap> = {}): ExamTap => ({
  id: nextId(),
  place_no: 1,
  word: '1:2:1',
  kind: 'mistake',
  made_at: '2026-12-24T10:00:00.000Z',
  removed_at: null,
  ...over,
});
