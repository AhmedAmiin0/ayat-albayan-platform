import { durationWords } from '@ab/money';
import { money, t } from '@ab/mobile-kit';
import { localDay, packageName } from '@/core/lib/money/format';
import type { MadePackage } from './one-booking.types';

/** What a form says of the package that an earlier try made. */
export const earlierLine = (made: MadePackage | undefined): string => {
  if (!made) throw new Error('no package was made');
  return t.subscriptions.madeEarlier
    .replace('{package}', packageName(made))
    .replace('{duration}', durationWords(made.duration, t.pricing))
    .replace('{price}', money(made.price, made.currency))
    .replace('{day}', localDay(made.starts_on));
};
