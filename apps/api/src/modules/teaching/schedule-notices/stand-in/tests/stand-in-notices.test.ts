import { describe, expect, it } from 'vitest';
import { lockScreenText } from '@/common/push/dispatch/push.lock-screen';
import type { PushTarget } from '@/common/push/push.service';
import {
  guardian,
  lessonRow,
  student,
} from '@/modules/teaching/schedule-notices/schedule-notices.fakes';
import {
  kept,
  NEW,
  row,
  STAND_IN,
  told,
} from '@/modules/teaching/schedule-notices/stand-in/stand-in.fakes';

describe('StandInNotices: a stand-in at the same hour (docs/83 §5.7)', () => {
  it('tells the family, the new teacher and the first one, each in their own zone', async () => {
    const { words } = await told(STAND_IN);
    expect(words).toEqual({
      pG1: [
        'lesson_rescheduled',
        'حلقة سهيلة يوم الاثنين 2 نوفمبر',
        'ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر في موعدها نفسه مع هدى سمير هذه المرة فقط.',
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
  });

  it('queues no WhatsApp: the booking confirmation went with the change', async () => {
    const { queued, sender } = await told(STAND_IN);
    expect(queued()).toEqual([]);
    expect(sender.kick).not.toHaveBeenCalled();
  });

  it('names every student and guardian once; an adult student hears it too', async () => {
    const sister = student({ id: 'S2', name: 'مريم', profile_id: 'pS2' });
    const own = student({
      ...{ id: 'S3', name: 'ليلى', profile_id: 'pG3' },
      guardian: guardian({ id: 'G3', profile_id: 'pG3' }),
    });
    const lesson_students = [student(), sister, own, null].map((one) => ({ student: one }));
    const { pushes, words } = await told(STAND_IN, row({ lesson_students }));
    expect(pushes.flatMap((p) => p.profileIds).sort()).toEqual(['pG1', 'pG3', 'pS2', 'pT1', 'pT2']);
    expect(words.pG1?.[2]).toContain('حلقة سهيلة ومريم يوم');
    expect(words.pT2?.[2]).toContain('حلقة مع سهيلة ومريم وليلى يوم');
    const opens = Object.fromEntries(pushes.map((p) => [p.profileIds.join(), p.data]));
    expect(opens).toMatchObject({
      pG1: { lessonId: 'L2', studentId: 'S1' },
      pG3: { lessonId: 'L2', studentId: 'S3' },
      pT2: { lessonId: 'L2', studentId: 'S1' },
    });
  });

  it('a lesson given back: its own teacher keeps it, and nobody reads «this time only»', async () => {
    const { words } = await told(STAND_IN, row({ stand_in_for: null }));
    expect(words.pG1?.[2]).toBe('ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر في موعدها نفسه مع هدى سمير.');
    expect(words.pT2?.[2]).toBe(
      'حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 11:00 ص باقية في موعدها معك.',
    );
    expect(words.pT1?.[2]).toBe('ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 10:00 ص مع هدى سمير.');
  });
});

describe('StandInNotices: «as usual»', () => {
  it('tells the lesson’s teacher that it stays, and no family', async () => {
    const { words, queued } = await told(kept('O1'), lessonRow({ teacher: NEW }));
    expect(words).toEqual({
      pT2: [
        'lesson_rescheduled',
        'حلقتك في موعدها',
        'حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 11:00 ص باقية في موعدها معك.',
      ],
    });
    expect(queued()).toEqual([]);
  });

  it('is told again when another leave asks about the same lesson', async () => {
    const first = await told(kept('O1'));
    const second = await told(kept('O2'));
    const subject = (pushes: readonly PushTarget[]) => pushes[0]?.subject;
    expect(subject(first.pushes)).not.toBe(subject(second.pushes));
  });

  it('is told again when the same leave asked once more: the lesson moved or the leave grew', async () => {
    const [first, again] = ['2026-10-30T09:00:00Z', '2026-10-30T10:00:00Z'];
    const subject = async (at: string) => (await told(kept('O1', at))).pushes[0]?.subject;
    expect(await subject(first)).toBe(await subject(first));
    expect(await subject(first)).not.toBe(await subject(again));
  });
});

describe('a stand-in on the lock screen', () => {
  it('shows first names, the day and the hour', async () => {
    const lesson = row({ lesson_students: [{ student: student({ name: 'سهيلة أحمد' }) }] });
    const { pushes } = await told(STAND_IN, lesson);
    const first = pushes.find((p) => p.profileIds.includes('pT1'));
    expect(first && lockScreenText(first).body).toBe(
      'ستكون حلقة سهيلة يوم الاثنين 2 نوفمبر الساعة 10:00 ص مع هدى هذه المرة فقط.',
    );
  });
});
