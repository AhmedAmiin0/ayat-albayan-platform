import { channelCardOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { CHANNEL_CARD_SAMPLES } from '../card-samples';

describe('CHANNEL_CARD_SAMPLES', () => {
  it('holds only cards the shared contract reads', () => {
    const all = [...CHANNEL_CARD_SAMPLES.answers, CHANNEL_CARD_SAMPLES.request,
      CHANNEL_CARD_SAMPLES.invite];
    for (const card of all) expect(channelCardOf(card)).toEqual(card);
  });
});
