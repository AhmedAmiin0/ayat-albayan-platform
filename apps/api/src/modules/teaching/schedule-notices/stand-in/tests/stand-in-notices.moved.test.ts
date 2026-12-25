import { describe, expect, it } from 'vitest';
import {
  NEW,
  row,
  STAND_IN,
  told,
} from '@/modules/teaching/schedule-notices/stand-in/stand-in.fakes';

/** The lesson was an hour earlier when its first teacher held it. */
const MOVED = { ...STAND_IN, fromStartsAt: '2026-11-02T07:00:00.000Z' };
const SAME_INSTANT = { ...STAND_IN, fromStartsAt: '2026-11-02T11:00:00+03:00' };

describe('StandInNotices: a stand-in at another hour (docs/81 §5.7)', () => {
  it('tells all three who teaches and the new hour', async () => {
    const { words, queued } = await told(MOVED);
    expect(words).toEqual({
      pG1: [
        'lesson_rescheduled',
        'تغيّر موعد حلقة سهيلة',
        'ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 8:00 ص مع هدى سمير هذه المرة فقط.',
      ],
      pT2: [
        'lesson_rescheduled',
        'حلقة جديدة لك',
        'لديك حلقة مع سهيلة يوم الاثنين 2 نوفمبر الساعة 11:00 ص، هذه المرة فقط.',
      ],
      pT1: [
        'lesson_cancelled',
        'حلقتك مع سهيلة',
        'ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 10:00 ص مع هدى سمير هذه المرة فقط.',
      ],
    });
    expect(queued()).toEqual([]);
  });

  it('given back at another hour: nobody reads «the same time» or «this time only»', async () => {
    const { words } = await told(MOVED, row({ stand_in_for: null, teacher: NEW }));
    expect(words).toEqual({
      pG1: [
        'lesson_rescheduled',
        'تغيّر موعد حلقة سهيلة',
        'ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 8:00 ص مع هدى سمير.',
      ],
      pT2: [
        'lesson_rescheduled',
        'تغيّر موعد حلقتك مع سهيلة',
        'عادت حلقة سهيلة إليك، وستكون يوم الاثنين 2 نوفمبر الساعة 11:00 ص.',
      ],
      pT1: [
        'lesson_cancelled',
        'حلقتك مع سهيلة',
        'ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 10:00 ص مع هدى سمير.',
      ],
    });
  });

  it('the same instant written in another zone is the same hour', async () => {
    const { words } = await told(SAME_INSTANT);
    expect(words.pG1?.[2]).toContain('في موعدها نفسه');
  });
});
