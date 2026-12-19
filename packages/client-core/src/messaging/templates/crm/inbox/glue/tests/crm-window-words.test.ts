import { describe, expect, it } from 'vitest';
import { crmWindowChipText, crmWindowOpenText } from '../crm-window-words';

const WORDS = {
  open: 'تبقّى {hours} و{minutes}.',
  chip: 'تبقّى {hours} للرد',
  hours: { one: 'ساعة واحدة', two: 'ساعتان', few: '{n} ساعات', other: '{n} ساعة' },
  minutes: { one: 'دقيقة واحدة', two: 'دقيقتان', few: '{n} دقائق', other: '{n} دقيقة' },
};

describe('the reply window words', () => {
  it('agrees hours and minutes with their count', () => {
    expect(crmWindowOpenText(WORDS, { hoursLeft: 21, minutesLeft: 8 })).toBe(
      'تبقّى 21 ساعة و8 دقائق.',
    );
    expect(crmWindowOpenText(WORDS, { hoursLeft: 1, minutesLeft: 2 })).toBe(
      'تبقّى ساعة واحدة ودقيقتان.',
    );
    expect(crmWindowOpenText(WORDS, { hoursLeft: 2, minutesLeft: 1 })).toBe(
      'تبقّى ساعتان ودقيقة واحدة.',
    );
    expect(crmWindowOpenText(WORDS, { hoursLeft: 10, minutesLeft: 59 })).toBe(
      'تبقّى 10 ساعات و59 دقيقة.',
    );
  });

  it('the chip: two hours in the dual, eleven and more singular', () => {
    expect(crmWindowChipText(WORDS, { hoursLeft: 2, minutesLeft: 5 })).toBe('تبقّى ساعتان للرد');
    expect(crmWindowChipText(WORDS, { hoursLeft: 3, minutesLeft: 0 })).toBe('تبقّى 3 ساعات للرد');
    expect(crmWindowChipText(WORDS, { hoursLeft: 11, minutesLeft: 1 })).toBe('تبقّى 11 ساعة للرد');
  });

  it('the chip under an hour counts the minutes, never «0 hours»', () => {
    expect(crmWindowChipText(WORDS, { hoursLeft: 0, minutesLeft: 45 })).toBe('تبقّى 45 دقيقة للرد');
    expect(crmWindowChipText(WORDS, { hoursLeft: 0, minutesLeft: 2 })).toBe('تبقّى دقيقتان للرد');
  });
});
