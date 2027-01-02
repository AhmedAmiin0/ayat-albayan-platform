import type { OfferLabels } from './offer-text';
import type { PriceListLabels } from './price-list';

const pack = (name: string, lessons: number) => ({ name, sessions: `${lessons} lessons` });

// Plain words, so a test reads the shape; the real Arabic text is pinned in @ab/shared.
export const listLabels: PriceListLabels = {
  listIntro: 'Our prices:',
  listDiscount: 'After {pct}% off',
  listDuration: 'Lessons of {duration}:',
  packages: {
    starter: pack('Starter', 8),
    standard: pack('Standard', 12),
    premium: pack('Premium', 16),
    bulk: pack('Bulk', 28),
    weekly: pack('Weekly', 4),
    monthly: pack('Monthly', 20),
    custom: { name: 'Custom' },
  },
  customSessions: { one: '1 lesson', two: '2 lessons', few: '{n} lessons', other: '{n} lessons' },
  durations: { '30': '30 min', '45': '45 min', '60': '60 min', '90': '90 min' },
  durationOther: '{n} minutes',
  currencies: { SAR: 'SR', AED: 'AED', QAR: 'QR', KWD: 'KD', OMR: 'OR', USD: '$' },
  perCircle: 'each',
  studentsLabel: 'Students',
  trialNote: 'The first lesson is free.',
};

/** The real bulk name says its own count, as ar.json's does. */
export const namedBulk = {
  ...listLabels,
  packages: {
    ...listLabels.packages,
    bulk: { name: 'The 28 lessons pack', sessions: '28 lessons' },
  },
};

export const offerLabels: OfferLabels = {
  ...listLabels,
  waIntro: 'Hello, our offer:',
  total: 'Total',
  discountLabel: 'Discount',
  afterDiscount: 'After discount',
};
