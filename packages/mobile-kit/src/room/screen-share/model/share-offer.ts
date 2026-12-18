import type { OfferInput, ShareOffer } from './share.types';

const hidden = (i: OfferInput): boolean => !i.enabled || !i.here;
/** Only a guest's token publishes data; a guardian waits for a grant from the people sheet. */
const cannotAsk = (i: OfferInput): boolean => i.role !== 'guest';

/** First match wins; a guest who may not share yet asks for it. */
const RULES: readonly (readonly [(i: OfferInput) => boolean, ShareOffer])[] = [
  [hidden, null],
  [(i) => i.on, 'stop'],
  [(i) => i.allowed, 'share'],
  [cannotAsk, null],
  [(i) => i.mine === 'pending', 'pending'],
];

export function shareOffer(input: OfferInput): ShareOffer {
  const hit = RULES.find(([when]) => when(input));
  return hit ? hit[1] : 'request';
}
