import { cn, RadioChips, t } from '@ab/web-kit';
import { MONEY } from '@/features/teaching/schedule/places/StudentPlaceForm/PlaceChoices/place-choices.helpers';
import type { PlaceMoneyProps } from './PlaceMoney.types';

/** The money is always a visible choice, never a rule nobody sees. */
export function PlaceMoney({ place, line }: PlaceMoneyProps) {
  return (
    <div className="grid gap-2">
      <RadioChips
        name="place-money"
        legend={t.lessons.place.money}
        options={MONEY}
        value={place.counted ? 'counted' : 'free'}
        onChange={(value) => place.setCounted(value === 'counted')}
      />
      <p
        aria-live="polite"
        className={cn('text-sm', line?.warns ? 'font-semibold text-danger' : 'text-ink-2')}
      >
        {line?.text}
      </p>
    </div>
  );
}
