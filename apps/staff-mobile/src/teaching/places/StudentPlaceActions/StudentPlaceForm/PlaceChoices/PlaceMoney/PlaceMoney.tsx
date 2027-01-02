import { View } from 'react-native';
import { ErrorLine, FilterPills, Note, space, t } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import {
  heldPills,
  MONEY_PILLS,
} from '@/teaching/places/StudentPlaceActions/StudentPlaceForm/PlaceChoices/place-choices.helpers';
import type { PlaceMoneyProps } from './PlaceMoney.types';

/** The money is always a visible choice, never a rule nobody sees. */
export function PlaceMoney({ place, lines: { money, early } }: PlaceMoneyProps) {
  return (
    <View style={{ gap: space[2] }}>
      <SectionLabel>{t.lessons.place.money}</SectionLabel>
      <FilterPills
        items={heldPills(MONEY_PILLS, place.isSaving)}
        value={place.counted ? 'counted' : 'free'}
        onChange={(value) => place.setCounted(value === 'counted')}
        accessibilityLabel={t.lessons.place.money}
        role="radiogroup"
        wrap
      />
      {money?.warns ? <ErrorLine message={money.text} /> : null}
      {money && !money.warns ? <Note>{money.text}</Note> : null}
      {early ? <ErrorLine message={early} /> : null}
    </View>
  );
}
