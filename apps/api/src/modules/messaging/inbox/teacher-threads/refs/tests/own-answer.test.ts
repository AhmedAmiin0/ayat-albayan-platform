import { describe, expect, it } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { answerForTeacher } from '@/modules/messaging/inbox/teacher-threads/refs';

// Synthetic values only (the repo is public).
const keys = new ThreadRefs('test-thread-ref-secret-0123456789abcdef').keys([]);
const OWN = 'اتصلوا على 0501234567';
const SEEN = 'اتصلوا على •••';
const answer = { id: 'm9', body: OWN, quote: { body: OWN }, replayed: false, same_request: false };

describe('answerForTeacher: the text she posted comes back as she typed it', () => {
  it.each([{ text: OWN }, { text: ` ${OWN}\n`, clientRequestId: 'r1' }])('%j', (posted) => {
    expect(answerForTeacher(answer, posted, keys)).toEqual({ ...answer, quote: { body: SEEN } });
  });

  it.each([{ text: 'اتصلوا على 0507654321' }, { text: SEEN }, { text: 5 }, {}, undefined, null])(
    'any other text stays masked: she posted %j',
    (posted) => {
      expect(answerForTeacher(answer, posted, keys)).toMatchObject({ body: SEEN });
    },
  );

  it('what is no answer to a sent text is masked whatever she posted', () => {
    const posted = { text: OWN };
    expect(answerForTeacher({ id: 'm9', body: OWN }, posted, keys)).toMatchObject({ body: SEEN });
    expect(answerForTeacher([answer], posted, keys)).toMatchObject([{ body: SEEN }]);
    expect(answerForTeacher(null, posted, keys)).toBeNull();
  });
});
