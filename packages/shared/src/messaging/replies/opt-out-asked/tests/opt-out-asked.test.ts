import { describe, expect, it } from 'vitest';
import { optOutAsked } from '../opt-out-asked';
import type { OptOutAsk } from '../opt-out-asked.schemas';

const ask = (over: Partial<OptOutAsk>): OptOutAsk => ({
  text: '',
  button: null,
  sender: 'other',
  answersMarketing: false,
  ...over,
});

describe('optOutAsked: our stop button', () => {
  it.each(['stop:lead-1', 'stop'])('the payload «%s» is a stop', (button) => {
    expect(optOutAsked(ask({ button, text: 'أي نص' }))).toBe('stop');
  });

  it('another button is no stop', () => {
    expect(optOutAsked(ask({ button: 'confirm:lesson-1' }))).toBe('no');
  });
});

describe('optOutAsked: a whole message that is a stop phrase', () => {
  it.each(['وقف', 'إيقاف', 'وقف الرسايل', 'وقف الرسائل!', 'STOP', ' Unsubscribe '])(
    '«%s» → stop',
    (text) => {
      expect(optOutAsked(ask({ text }))).toBe('stop');
    },
  );

  it.each(['ممكن وقف الرسائل لو سمحت', 'لا تقف', 'stop please', 'وقفت الحلقة', ''])(
    '«%s» → no: a stop word inside a longer sentence is not a stop here',
    (text) => {
      expect(optOutAsked(ask({ text }))).toBe('no');
    },
  );
});

describe('optOutAsked: «إلغاء الاشتراك» from a family', () => {
  it('may mean the lesson package: staff decide', () => {
    expect(optOutAsked(ask({ text: 'إلغاء الاشتراك', sender: 'family' }))).toBe('ask_staff');
  });

  it('as a reply to a marketing message it is a stop', () => {
    const text = 'إلغاء الاشتراك';
    expect(optOutAsked(ask({ text, sender: 'family', answersMarketing: true }))).toBe('stop');
  });

  it('from a lead it is a stop, as today', () => {
    expect(optOutAsked(ask({ text: 'الغاء الاشتراك' }))).toBe('stop');
  });

  it('another stop phrase from a family is a stop', () => {
    expect(optOutAsked(ask({ text: 'وقف الرسائل', sender: 'family' }))).toBe('stop');
  });
});
