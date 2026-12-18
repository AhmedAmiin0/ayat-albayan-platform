import { describe, expect, it } from 'vitest';
import { copyMessages } from '../multi-copy';

const opts = { tz: 'Asia/Riyadh', cycle: '24' as const, locale: 'ar' as const };
const a = { sender: 'أم يوسف', at: '2026-12-18T07:31:00Z', text: 'السلام عليكم' };
const b = { sender: 'زهراء', at: '2026-12-18T07:34:00Z', text: 'وعليكم السلام\nأهلًا بكِ' };

describe('copyMessages: several messages as one text', () => {
  it('heads each message «sender · time» in the viewer’s zone, one blank line apart', () => {
    expect(copyMessages([a, b], opts)).toBe(
      'أم يوسف · 10:31\nالسلام عليكم\n\nزهراء · 10:34\nوعليكم السلام\nأهلًا بكِ',
    );
  });

  it('reads the time in the viewer’s zone and clock', () => {
    const cairo = copyMessages([a], { ...opts, tz: 'Africa/Cairo', cycle: '12' });
    expect(cairo.split('\n')[0]).toMatch(/^أم يوسف · 9:31/);
  });

  it('keeps the order it is given, whatever the times', () => {
    expect(copyMessages([b, a], opts).startsWith('زهراء')).toBe(true);
  });

  it('leaves internal notes out', () => {
    expect(copyMessages([a, { ...b, internal: true }], opts)).toBe('أم يوسف · 10:31\nالسلام عليكم');
  });

  it('is empty for nothing, or only notes', () => {
    expect(copyMessages([], opts)).toBe('');
    expect(copyMessages([{ ...a, internal: true }], opts)).toBe('');
  });

  it('keeps a long text whole', () => {
    const long = 'ب'.repeat(5000);
    expect(copyMessages([{ ...a, text: long }], opts).endsWith(long)).toBe(true);
  });
});
