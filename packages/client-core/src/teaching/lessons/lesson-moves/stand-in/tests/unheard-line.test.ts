import ar from '@ab/shared/i18n/ar.json';
import { aLeaveLesson } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { unheardLine } from '..';

const W = ar.hr.standIn.noAccount;
const huda = { name: 'هدى سمير', is_regular: false, has_login: true };
const row = aLeaveLesson().build();
const silent = aLeaveLesson().withoutLogin().build();
const line = (over: Partial<Parameters<typeof unheardLine>[0]> = {}) =>
  unheardLine({ row, choice: 'stand_in', teacher: huda, words: W, separator: '، ', ...over });

describe('a teacher without an account is phoned, never «told» (docs/83-hr.md §5.7)', () => {
  it('says nothing of its own while everybody can be told', () => {
    expect(line()).toBeNull();
    expect(line({ choice: 'keep' })).toBeNull();
  });

  it('chosen by name, nobody knows whether there is an account: it says so', () => {
    expect(line({ teacher: { name: 'أمل فهد', is_regular: false } })).toBe(
      'يصل الخبر إلى: الأسرة، البديل/ة، المعلم/ة صاحب/ة الإجازة. إن لم يكن لدى أمل فهد حساب على المنصة فيُرجى الاتصال هاتفيًا.',
    );
  });

  it('the stand-in, by name; the others are still told', () => {
    expect(line({ teacher: { ...huda, has_login: false } })).toBe(
      'يصل الخبر إلى: الأسرة، المعلم/ة صاحب/ة الإجازة. بلا حساب على المنصة: هدى سمير. يُرجى الاتصال هاتفيًا.',
    );
  });

  it('the teacher on leave', () => {
    expect(line({ row: silent })).toBe(
      'يصل الخبر إلى: الأسرة، البديل/ة. بلا حساب على المنصة: محمود علي. يُرجى الاتصال هاتفيًا.',
    );
  });

  it('both, and a lesson that goes back to its own teacher', () => {
    const regular = { name: 'سارة حسن', is_regular: true, has_login: false };
    expect(line({ row: silent, teacher: regular })).toContain('سارة حسن، محمود علي');
    expect(line({ teacher: regular })).toContain(`${W.family}، ${W.before}.`);
  });

  it('«as usual» for a teacher who cannot be told', () => {
    expect(line({ row: silent, choice: 'keep' })).toBe(
      `${W.keep} بلا حساب على المنصة: محمود علي. يُرجى الاتصال هاتفيًا.`,
    );
  });

  it('a move and a cancel have a message of their own, so nothing is said here', () => {
    for (const choice of ['move', 'cancel', null] as const)
      expect(line({ row: silent, choice })).toBeNull();
  });
});
