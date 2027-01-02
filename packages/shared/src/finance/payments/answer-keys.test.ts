import { expect, it } from 'vitest';
import { ANSWER_KEYS_HEADER, REPLAYED_KEY } from './answer-keys';
import { salesPaymentRecordedSchema } from '../../sales/student-file/subscribe.schemas';

// Installed apps send these two words for good: another spelling would hide the key from them.
it('the header and the key keep their spelling', () => {
  expect([ANSWER_KEYS_HEADER, REPLAYED_KEY]).toEqual(['X-AB-Answers', 'replayed']);
});

it('the key is one that the sales answer knows', () => {
  expect(Object.keys(salesPaymentRecordedSchema.shape)).toContain(REPLAYED_KEY);
});
