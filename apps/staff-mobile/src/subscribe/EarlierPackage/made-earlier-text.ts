import { durationWords } from '@ab/money';
import { money, t } from '@ab/mobile-kit';
import { localDay, packageName } from '@/core/lib/money/format';
import type { MadePackage } from './EarlierPackage.types';

export const madeEarlierText = (made: MadePackage): string =>
  t.subscriptions.madeEarlier
    .replace('{package}', packageName(made))
    .replace('{duration}', durationWords(made.duration, t.pricing))
    .replace('{price}', money(made.price, made.currency))
    .replace('{day}', localDay(made.starts_on));
