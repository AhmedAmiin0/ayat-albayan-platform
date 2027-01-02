import { RadioChips, t } from '@ab/web-kit';
import {
  MONEY,
  WARNS,
} from '@/features/teaching/schedule/places/StudentPlaceForm/PlaceChoices/place-choices.helpers';
import type { PlaceMoneyProps } from './PlaceMoney.types';

/** The money is always a visible choice, never a rule nobody sees. */
export function PlaceMoney({ place, lines: { money, early } }: PlaceMoneyProps) {
  return (
    <div className="grid gap-2">
      <RadioChips
        name="place-money"
        legend={t.lessons.place.money}
        options={MONEY}
        value={place.counted ? 'counted' : 'free'}
        onChange={(value) => place.setCounted(value === 'counted')}
        disabled={place.isSaving}
      />
      <div aria-live="polite" className="grid gap-1 text-sm">
        <p className={money?.warns ? WARNS : 'text-ink-2'}>{money?.text}</p>
        {early && <p className={WARNS}>{early}</p>}
      </div>
    </div>
  );
}
