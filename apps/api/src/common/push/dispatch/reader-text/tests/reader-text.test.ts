import { lessonWhenText } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { textFor, wordsFor } from '@/common/push/dispatch/reader-text';

// Synthetic values only (the repo is public).
const PHONE = '+201000000123';
const TYPED = { title: `طلب من ${PHONE}`, body: 'أم سارة: رقمي ٠١٠٠ ٠٠٠ ٠١٢٣' };

describe('textFor: one notification, as each role may read it', () => {
  it('a teacher reads neither the number in the title nor the one in the body', () => {
    expect(textFor('teacher', TYPED)).toEqual({ title: 'طلب من •••', body: 'أم سارة: رقمي •••' });
  });

  it('a teacher keeps a meeting link, a price and the lesson’s time', () => {
    const when = lessonWhenText(new Date('2026-12-16T17:30:00Z'), 'Africa/Cairo');
    const agreed = 'أم سارة: نؤجل إلى 16/12/2026 5 م';
    for (const body of ['https://zoom.us/j/81234567890', 'الباقة 1200 1500', when, agreed]) {
      expect(textFor('teacher', { title: when, body })).toEqual({ title: when, body });
    }
  });

  it.each(['admin', 'sales', 'guardian', 'student', null] as const)(
    '%s reads the text as written',
    (role) => {
      expect(textFor(role, TYPED)).toEqual(TYPED);
    },
  );
});

describe('wordsFor: what an event quotes, before a lock screen shortens it', () => {
  const EVENT = {
    kind: 'channel_message',
    title: `طلب من ${PHONE}`,
    vars: { name: PHONE, text: 'رقمي 010/00000123', lessons: 12000000 },
  };

  it('a teacher’s copy quotes no number; a count and the rest of the event stay', () => {
    expect(wordsFor('teacher', EVENT)).toEqual({
      kind: 'channel_message',
      title: 'طلب من •••',
      vars: { name: '•••', text: 'رقمي •••', lessons: 12000000 },
    });
  });

  it('an event without its own title gets none', () => {
    expect(wordsFor('teacher', { vars: { text: 'سلام' } })).toEqual({ vars: { text: 'سلام' } });
  });

  it.each(['admin', 'sales', 'guardian', 'student', null] as const)('%s: as sent', (role) => {
    expect(wordsFor(role, EVENT)).toBe(EVENT);
  });
});
