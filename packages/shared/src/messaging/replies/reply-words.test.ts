import { describe, expect, it } from 'vitest';
import { quickReplyIntent } from './quick-reply';
import { STOP_FRAGMENTS, STOP_PHRASES } from './reply-words';

const holdsFragment = (text: string): boolean =>
  STOP_FRAGMENTS.some((fragment) => text.toLowerCase().includes(fragment));

describe('STOP_FRAGMENTS: the database filter never loses a request to stop', () => {
  it.each(STOP_PHRASES)('the phrase «%s» holds one', (phrase) => {
    expect(holdsFragment(phrase)).toBe(true);
  });

  it.each([
    'وقف',
    'وقّف الرسايل',
    'وقف الرسائل لو سمحتم',
    'إيقاف',
    'أريد إيقاف الرسائل',
    'ايقاف',
    'إلغاء الاشتراك',
    'الغاء الاشتراك',
    'إلغاء الإشتراك',
    'STOP',
    'Stop',
    'Unsubscribe',
  ])('as people type it, «%s» reads as stop and holds one', (text) => {
    expect(quickReplyIntent(text)).toBe('stop');
    expect(holdsFragment(text)).toBe(true);
  });
});
