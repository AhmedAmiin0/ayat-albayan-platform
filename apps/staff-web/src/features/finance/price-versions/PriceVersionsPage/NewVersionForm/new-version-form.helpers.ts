import type { WeeklyDuration } from '@ab/money';
import { t } from '@ab/web-kit';
import { durationLabel } from '@/features/finance/pricing';
import type { PriceInputProps } from './NewVersionForm.types';

/** The draft's own issue texts, read when shown so text overrides loaded after boot apply. */
export const draftMessages = () => ({
  price_invalid: t.priceVersions.invalidPrice,
  unchanged: t.priceVersions.unchanged,
});

/** A SAR price field: Western digits, left to right, a whole number keypad on phones. */
export const priceInput = (minutes: WeeklyDuration): PriceInputProps => ({
  label: durationLabel(minutes),
  dir: 'ltr',
  inputMode: 'numeric',
  required: true,
  messages: draftMessages(),
});
