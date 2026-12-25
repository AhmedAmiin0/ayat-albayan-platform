import { t } from '@ab/web-kit';
import { durationLabel } from '@/features/finance/pricing';
import { moneyText, packageName } from '@/features/finance/subscriptions/format';
import { dateLabel } from '@/features/teaching/schedule';
import type { MadePackage } from './EarlierPackage.types';

export const madeEarlierText = (made: MadePackage): string =>
  t.subscriptions.madeEarlier
    .replace('{package}', packageName(made))
    .replace('{duration}', durationLabel(made.duration))
    .replace('{price}', moneyText(made.price, made.currency))
    .replace('{day}', dateLabel(made.starts_on));
