import { View } from 'react-native';
import { ErrorLine, FilterPills, Note, space, t } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { MONEY_PILLS } from '@/teaching/places/StudentPlaceActions/StudentPlaceForm/PlaceChoices/place-choices.helpers';
import type { PlaceMoneyProps } from './PlaceMoney.types';

/** The money is always a visible choice, never a rule nobody sees. */
export function PlaceMoney({ place, line }: PlaceMoneyProps) {
  return (
    <View style={{ gap: space[2] }}>
      <SectionLabel>{t.lessons.place.money}</SectionLabel>
      <FilterPills
        items={MONEY_PILLS}
        value={place.counted ? 'counted' : 'free'}
        onChange={(value) => place.setCounted(value === 'counted')}
        accessibilityLabel={t.lessons.place.money}
        role="radiogroup"
        wrap
      />
      {line?.warns ? <ErrorLine message={line.text} /> : null}
      {line && !line.warns ? <Note>{line.text}</Note> : null}
    </View>
  );
}
