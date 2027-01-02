import { describe, expect, it } from 'vitest';
import { answerOf } from '@/modules/finance/stripe/renewals/store/answers';
import { ago, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';
import { aFile, aSent, aTeachers, PHONE, wrote } from './family-message.builder';
import type { FamilyMessage } from '@/modules/finance/stripe/renewals/store/store.types';

const SECOND = '+966500000002';
const answer = (rows: readonly FamilyMessage[], since = ago(30)) =>
  answerOf(rows, { since, now: NOW });
const voice = (over: Partial<FamilyMessage> = {}) =>
  aFile({ media_mime: 'audio/ogg; codecs=opus', interactive_payload: { type: 'audio' }, ...over });

describe('answerOf: what the family says to our message', () => {
  it('a text, with the number and the line to answer on', () => {
    const at = ago(1);
    expect(answer([wrote('نعم')])).toEqual({ kind: 'text', phone: PHONE, line: 'chat', at });
  });

  it('a text without a line came on the notifications number', () => {
    expect(answer([wrote('نعم', { line: null })])).toMatchObject({ line: 'notifications' });
  });

  it('the newest text is answered', () => {
    const rows = [
      wrote('كم السعر', { created_at: ago(3) }),
      wrote('نعم', { created_at: ago(2), phone_e164: SECOND, line: 'notifications' }),
    ];
    const at = ago(2);
    expect(answer(rows)).toEqual({ kind: 'text', phone: SECOND, line: 'notifications', at });
  });

  it.each([
    ['stop', wrote('وقف الرسائل')],
    ['file', aFile()],
    ['file', aFile({ media_mime: 'application/pdf', interactive_payload: { type: 'document' } })],
    ['paid', wrote('تم التحويل')],
    ['no', wrote('لا شكرا')],
    ['voice', voice()],
  ] as const)('%s', (kind, row) => {
    expect(answer([row])).toEqual({ kind });
  });

  it('the one a person must see first wins, whatever came last', () => {
    const rows = [
      wrote('وقف', { created_at: ago(6) }),
      aFile({ created_at: ago(5) }),
      wrote('حولت', { created_at: ago(4) }),
      wrote('لا نريد', { created_at: ago(3) }),
      wrote('نعم', { created_at: ago(2) }),
      voice({ created_at: ago(1) }),
    ];
    const kinds = rows.map((_, i) => answer(rows.slice(i))?.kind);
    expect(kinds).toEqual(['stop', 'file', 'paid', 'no', 'text', 'voice']);
  });

  it('nothing: no answer', () => {
    expect(answer([])).toBeNull();
  });
});

describe('answerOf leaves out', () => {
  it.each([
    ['what came before the last step', wrote('نعم', { created_at: ago(30) })],
    ['what is older than 24 h', wrote('نعم', { created_at: ago(24.01) })],
    ['a reaction', wrote(null, { interactive_payload: { type: 'reaction' } })],
    ['an edit', wrote('نعم', { interactive_payload: { type: 'edit' } })],
    ['a sticker', aFile({ media_mime: 'image/webp', interactive_payload: { type: 'sticker' } })],
    ['the calls number', wrote('نعم', { line: 'calls' })],
    ['an answer to a lesson message', wrote('نعم', { lesson_id: 'lesson-1' })],
    ['our own message', aSent()],
    ['an empty text', wrote('  ')],
  ])('%s', (_name, row) => {
    expect(answer([row])).toBeNull();
  });

  it('an answer to a teacher: her message was the last one on that number', () => {
    const teacher = aTeachers({ created_at: ago(3) });
    const old = aTeachers({ created_at: ago(40) });
    const text = wrote('نعم', { created_at: ago(2) });
    expect(answer([teacher, text])).toBeNull();
    expect(answer([old, text])).toBeNull();
    expect(answer([teacher, aFile({ created_at: ago(2) })])).toBeNull();
  });

  it('but not when the office wrote after her, or she wrote later or on another number', () => {
    const text = wrote('نعم', { created_at: ago(2) });
    const office = aSent({ created_at: ago(2.5) });
    expect(answer([aTeachers({ created_at: ago(3) }), office, text])).toMatchObject({
      kind: 'text',
    });
    expect(answer([text, aTeachers({ created_at: ago(1) })])).toMatchObject({ kind: 'text' });
    const other = aTeachers({ created_at: ago(3), phone_e164: SECOND });
    expect(answer([other, text])).toMatchObject({ kind: 'text' });
  });

  it('nobody answers a message that never arrived: then it was the teacher’s before it', () => {
    const teacher = aTeachers({ created_at: ago(4) });
    const text = wrote('نعم', { created_at: ago(2) });
    const held = { created_at: ago(3), status: 'failed', dedup_key: 'renewal_link:p1' } as const;
    expect(answer([teacher, aSent({ ...held, error_code: '131049' }), text])).toBeNull();
    const maybe = aSent({ ...held, error_code: 'uncertain' });
    expect(answer([teacher, maybe, text])).toMatchObject({ kind: 'text' });
  });

  it('exactly 24 h is still an answer', () => {
    expect(answer([wrote('نعم', { created_at: ago(24) })])).toMatchObject({ kind: 'text' });
  });
});
