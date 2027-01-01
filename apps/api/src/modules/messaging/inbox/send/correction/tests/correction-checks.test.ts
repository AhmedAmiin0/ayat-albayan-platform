import { afterEach, describe, expect, it } from 'vitest';
import { ar } from '@/common/infra/i18n/server-text';
import { assertRepliesToOriginal, sameRequest, withSameRequest } from '@/modules/messaging/inbox/send/correction/correction-checks';

// Review of #694 (round 4, item 1): the SERVER says whether a replayed first row is this very
// correction, under the admins' live wording or the bundled one, so no client guesses the prefix.
const DEFAULT_PREFIX = ar.inbox.correction.prefix;
const O1 = 'o1';
const input = (text: string, correctsId: string | undefined = O1) => ({
  text,
  clientRequestId: 'r1',
  correctsId,
});

afterEach(() => {
  ar.inbox.correction.prefix = DEFAULT_PREFIX;
});

describe('sameRequest (a row sent before correction_text was kept)', () => {
  it('admin-reworded prefix + a retry from a stale client: recognised', () => {
    ar.inbox.correction.prefix = 'تعديل: ';
    const first = { body: 'تعديل: الساعة الخامسة', corrects_id: O1, correction_text: null };
    expect(sameRequest(first, input('الساعة الخامسة'))).toBe(true);
    expect(sameRequest(first, input(`${DEFAULT_PREFIX}الساعة الخامسة`))).toBe(true);
  });

  it('a first row under the bundled prefix (written before the rewording) is recognised', () => {
    ar.inbox.correction.prefix = 'تعديل: ';
    const first = { body: `${DEFAULT_PREFIX}الساعة الخامسة`, corrects_id: O1, correction_text: null };
    expect(sameRequest(first, input(' الساعة الخامسة '))).toBe(true);
  });

  it('another text, another original or a plain send: not the same request', () => {
    const first = { body: `${DEFAULT_PREFIX}الساعة الخامسة`, corrects_id: O1, correction_text: null };
    expect(sameRequest(first, input('الخامسة'))).toBe(false);
    expect(sameRequest(first, input('الساعة الخامسة', 'o2'))).toBe(false);
    expect(sameRequest(first, { text: 'الساعة الخامسة', clientRequestId: 'r1' })).toBe(false);
    expect(sameRequest({ body: 'الساعة الخامسة', corrects_id: null, correction_text: null }, input('الساعة الخامسة')))
      .toBe(false);
  });
});

describe('sameRequest of a plain text: what a masked answer cannot tell the sender', () => {
  const plain = (text: string) => ({ text, clientRequestId: 'r1' });
  const first = { body: 'رقمها 0501234567', corrects_id: null, correction_text: null };

  it('the stored text again, however it is spaced around, is this request', () => {
    expect(sameRequest(first, plain('رقمها 0501234567'))).toBe(true);
    expect(sameRequest(first, plain(' رقمها 0501234567\n'))).toBe(true);
  });

  it('another number is another text; a row with no text or no row is never the same', () => {
    expect(sameRequest(first, plain('رقمها 0507654321'))).toBe(false);
    expect(sameRequest({ ...first, body: null }, plain('رقمها 0501234567'))).toBe(false);
    expect(sameRequest(undefined, plain('رقمها 0501234567'))).toBe(false);
  });
});

describe('withSameRequest', () => {
  const echo = { body: `${DEFAULT_PREFIX}الخامسة`, corrects_id: O1, correction_text: 'الخامسة' };
  it('only a replay carries the flag; a send without the stored row is never the same', () => {
    expect(withSameRequest({ echo, replayed: true }, input('الخامسة')).sameRequest).toBe(true);
    expect(withSameRequest({ replayed: true }, input('الخامسة')).sameRequest).toBe(false);
    expect(withSameRequest({ echo, replayed: false }, input('الخامسة'))).not.toHaveProperty(
      'sameRequest',
    );
  });
});

describe('assertRepliesToOriginal', () => {
  it('a correction without the wamid context: 409 correction_other_number', () => {
    expect(() => assertRepliesToOriginal(O1, { reply_to_wa_id: null })).toThrow();
    expect(() => assertRepliesToOriginal(O1, { reply_to_wa_id: 'wamid.O' })).not.toThrow();
    expect(() => assertRepliesToOriginal(undefined, {})).not.toThrow();
  });
});
