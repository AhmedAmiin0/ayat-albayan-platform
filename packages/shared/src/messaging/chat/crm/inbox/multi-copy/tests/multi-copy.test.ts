import { describe, expect, it } from 'vitest';
import { copyMessages } from '../multi-copy';
import type { CopyMessage } from '../multi-copy.types';

const RIYADH = {
  clock: { tz: 'Asia/Riyadh', cycle: '24', locale: 'ar' },
  mediaLabel: '[ملف]',
} as const;

const msg = (over: Partial<CopyMessage>): CopyMessage => ({
  sender: 'أم سارة',
  at: '2026-12-18T07:05:00Z',
  kind: 'text',
  text: 'السلام عليكم',
  ...over,
});

describe('copyMessages: several messages as one text («الاسم · الوقت» then the text)', () => {
  it('heads each message with its sender and time in the viewer’s zone, a blank line between', () => {
    const text = copyMessages(
      [msg({}), msg({ sender: 'هند', at: '2026-12-18T07:10:00Z', text: 'وعليكم السلام' })],
      RIYADH,
    );
    expect(text).toBe(
      'أم سارة · 18 ديسمبر 10:05\nالسلام عليكم\n\nهند · 18 ديسمبر 10:10\nوعليكم السلام',
    );
  });

  it('reads the time in the zone and clock the viewer chose', () => {
    const cairo = { ...RIYADH, clock: { tz: 'Africa/Cairo', cycle: '12', locale: 'ar' } } as const;
    expect(copyMessages([msg({})], cairo)).toBe('أم سارة · 18 ديسمبر 9:05 ص\nالسلام عليكم');
  });

  it('orders by time ascending, offsets read as instants', () => {
    const late = msg({ sender: 'ب', at: '2026-12-18T07:30:00Z', text: '2' });
    const early = msg({ sender: 'أ', at: '2026-12-18T10:20:00+03:00', text: '1' });
    expect(
      copyMessages([late, early], RIYADH)
        .split('\n\n')
        .map((b) => b.split('\n')[1]),
    ).toEqual(['1', '2']);
  });

  it('always leaves internal notes out', () => {
    const note = msg({ kind: 'note', text: 'لا تُرسل', at: '2026-12-18T07:06:00Z' });
    expect(copyMessages([note, msg({})], RIYADH)).toBe('أم سارة · 18 ديسمبر 10:05\nالسلام عليكم');
    expect(copyMessages([note], RIYADH)).toBe('');
  });

  it('gives a file without a caption the placeholder, and keeps a caption', () => {
    const bare = copyMessages([msg({ kind: 'media', text: null })], RIYADH);
    expect(bare.split('\n')[1]).toBe('[ملف]');
    const blank = copyMessages([msg({ kind: 'media', text: '  ' })], RIYADH);
    expect(blank.split('\n')[1]).toBe('[ملف]');
    const captioned = copyMessages([msg({ kind: 'media', text: 'الواجب' })], RIYADH);
    expect(captioned.split('\n')[1]).toBe('الواجب');
  });

  it('copies nothing from nothing', () => {
    expect(copyMessages([], RIYADH)).toBe('');
  });
});
