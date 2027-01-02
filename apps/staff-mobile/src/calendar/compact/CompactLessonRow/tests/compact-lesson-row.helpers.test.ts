import { t } from '@ab/mobile-kit';
import { lessonStatusText } from '@/core/ui/feedback/lesson-status';
import {
  rowSpoken,
  rowWords,
} from '@/calendar/compact/CompactLessonRow/compact-lesson-row.helpers';

const text = lessonStatusText(true);
const base = { status: 'scheduled' as const, running: false, hideStatus: false, text };

test('a lesson to confirm shows its status word in its tone', () => {
  expect(rowWords(base)).toEqual([
    { word: text.word('scheduled'), tone: text.look('scheduled').tone },
  ]);
});

test('a running confirmed lesson shows only «running»', () => {
  const running = { ...base, status: 'confirmed' as const, running: true };
  expect(rowWords(running)).toEqual([{ word: t.lessons.sheet.live, tone: 'ok' }]);
  expect(rowSpoken(running)).toBe(t.lessons.sheet.live);
});

test('a running lesson still to confirm keeps both words', () => {
  expect(rowWords({ ...base, running: true })).toHaveLength(2);
  expect(rowSpoken({ ...base, running: true })).toBe(
    `${t.lessons.sheet.live} · ${text.label('scheduled')}`,
  );
});

test('a status pill hides the shared word on screen, never in what the reader hears', () => {
  expect(rowWords({ ...base, hideStatus: true })).toEqual([]);
  expect(rowSpoken({ ...base, hideStatus: true })).toBe(text.label('scheduled'));
});

test('the viewer’s own word stands in place of the status, shown and spoken', () => {
  const own = { label: 'left: A', tone: 'act' } as const;
  const row = { status: 'completed', running: false, hideStatus: false, text, own } as const;
  expect(rowWords(row)).toEqual([{ word: 'left: A', tone: 'act' }]);
  expect(rowSpoken(row)).toBe('left: A');
});
