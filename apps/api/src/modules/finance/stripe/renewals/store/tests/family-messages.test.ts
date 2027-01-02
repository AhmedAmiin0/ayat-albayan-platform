import { describe, expect, it } from 'vitest';
import {
  receiptsIn,
  staffWroteSince,
  writtenTo,
} from '@/modules/finance/stripe/renewals/store/family-messages';
import type { FamilyMessage } from '@/modules/finance/stripe/renewals/store/store.types';
import { ago } from '@/modules/finance/stripe/renewals/tests/renewal.builder';
import { aFile, aSent, aTeachers, wrote } from './family-message.builder';

const CHILDREN = [
  { id: 'student-1', name: 'سارة أحمد', guardian_id: 'guardian-1' },
  { id: 'student-2', name: 'مريم أحمد', guardian_id: 'guardian-1' },
];
const aTemplate = (name: string | null, over: Partial<FamilyMessage> = {}) =>
  aSent({
    template_key: 'package_finished',
    template_params: name === null ? null : { '1': name },
    body: null,
    ...over,
  });

describe('writtenTo: whom a renewal message since the last lesson names', () => {
  const written = (...rows: FamilyMessage[]) =>
    writtenTo(rows, {
      since: ago(48),
      children: CHILDREN,
      studentId: 'student-1',
      ownKey: 'renewal_link:finished',
    });

  it('none went out', () => {
    expect(written(wrote('package_finished'), aSent())).toBeNull();
  });

  it.each([
    ['the whole name', 'سارة أحمد'],
    ['the whole name in another spelling', 'ساره احمد'],
    ['the first name', 'سارة'],
  ])('this child, by %s', (_name, name) => {
    expect(written(aTemplate(name))).toBe('this_child');
    const link = { template_key: 'academy_package_renewal_link_v1' };
    expect(written(aTemplate(name, link))).toBe('this_child');
  });

  it('a sibling on the same number is not counted', () => {
    expect(written(aTemplate('مريم أحمد'))).toBeNull();
    expect(written(aTemplate('مريم'), aTemplate('سارة'))).toBe('this_child');
  });

  it('no child of the family, or no name: unclear, unless another message names this child', () => {
    expect(written(aTemplate('ليلى'))).toBe('unclear');
    expect(written(aTemplate('أحمد'))).toBe('unclear');
    expect(written(aTemplate(null))).toBe('unclear');
    expect(written(aTemplate('ليلى'), aTemplate('سارة'))).toBe('this_child');
  });

  it.each(['academy_package_renewal_link_v1', 'package_finished'])(
    'the old script’s text of %s is read line by line',
    (key) => {
      const relayed = (line: string) =>
        aTemplate(null, { template_key: null, body: `[${key}]\n${line}\n8` });
      expect(written(relayed('سارة أحمد'))).toBe('this_child');
      expect(written(relayed('مريم أحمد'))).toBeNull();
      expect(written(relayed('ليلى'))).toBe('unclear');
    },
  );

  it('another template or text of ours is no renewal message', () => {
    const relayed = aTemplate(null, { template_key: null, body: '[lesson_reminder]\nسارة أحمد' });
    expect(written(aTemplate('سارة', { template_key: 'report_ready' }), relayed)).toBeNull();
  });

  it('one made by hand under the key of the fallback counts; our own link does not', () => {
    const byHand = { dedup_key: 'package_finished:finished', created_by: null };
    expect(written(aTemplate('سارة', byHand))).toBe('this_child');
    expect(written(aTemplate('سارة', { dedup_key: 'renewal_link:finished' }))).toBeNull();
    expect(written(aTemplate('سارة', { dedup_key: 'renewal_link:other' }))).toBe('this_child');
  });

  it('before the last lesson, or not gone out at all: not counted', () => {
    expect(written(aTemplate('سارة', { created_at: ago(48.1) }))).toBeNull();
    const failed = { status: 'failed', error_code: '131026' } as const;
    expect(written(aTemplate('سارة', failed))).toBeNull();
    const maybe = { status: 'failed', error_code: 'uncertain' } as const;
    expect(written(aTemplate('سارة', maybe))).toBe('this_child');
  });
});

describe('staffWroteSince: the office is already talking with the family', () => {
  const since = ago(2);
  it.each([
    ['an admin', aSent(), true],
    ['an assistant', aSent({ dedup_key: 'sales:s1:+966500000001:r1' }), true],
    ['typed in the WhatsApp app', aSent({ dedup_key: null, created_by: null }), true],
    ['a teacher', aTeachers(), false],
    ['a job', aSent({ dedup_key: 'lesson_reminder:l1', created_by: null }), false],
    ['a template without a key', aTemplate('سارة', { dedup_key: null, created_by: null }), false],
    ['an author without a key', aSent({ dedup_key: null }), false],
    ['the family', wrote('نعم'), false],
    ['before the last step', aSent({ created_at: ago(2) }), false],
  ])('%s: %s', (_name, row, wroteToThem) => {
    expect(staffWroteSince([row], since)).toBe(wroteToThem);
  });
});

describe('receiptsIn: files of the family that may be a receipt', () => {
  const around = { from: ago(120), until: ago(0) };
  it('photos and PDFs in the window, its ends included', () => {
    const first = aFile({ created_at: ago(120) });
    const last = aFile({ created_at: ago(0), media_mime: 'application/pdf' });
    const outside = aFile({ created_at: ago(120.1) });
    const late = aFile({ created_at: ago(-0.1) });
    expect(receiptsIn([outside, first, last, late], around)).toEqual([first, last]);
  });

  it('not a sticker, a voice note, a text, an answer to a teacher or a lesson, nor our own', () => {
    const rows = [
      aFile({ media_mime: 'image/webp', interactive_payload: { type: 'sticker' } }),
      aFile({ media_mime: 'audio/ogg' }),
      wrote('تم'),
      aFile({ lesson_id: 'lesson-1' }),
      aFile({ direction: 'outbound' }),
    ];
    expect(receiptsIn(rows, around)).toEqual([]);
    expect(receiptsIn([aTeachers({ created_at: ago(2) }), aFile()], around)).toEqual([]);
  });
});
