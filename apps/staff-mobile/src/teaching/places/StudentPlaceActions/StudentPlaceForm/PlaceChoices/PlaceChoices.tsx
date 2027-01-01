import { View } from 'react-native';
import { ErrorState, FilterPills, Note, space, t } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { coverText, heldPills, SCOPE_LABEL, SCOPE_PILLS } from './place-choices.helpers';
import type { PlaceChoicesProps } from './PlaceChoices.types';
import { PlaceMoney } from './PlaceMoney';

/** Which lessons, how they count, and who hears of it. */
export function PlaceChoices({ action, place, refusal }: PlaceChoicesProps) {
  const { lines } = place;
  const cover = coverText(place);
  if (refusal) return <ErrorState message={refusal} onRetry={place.retryPreview} />;
  if (!lines) return <Note>{t.common.loading}</Note>;
  return (
    <View style={{ gap: space[4] }}>
      {place.canRepeat ? (
        <View style={{ gap: space[2] }}>
          <SectionLabel>{SCOPE_LABEL[action]}</SectionLabel>
          <FilterPills
            items={heldPills(SCOPE_PILLS, place.isSaving)}
            value={place.scope}
            onChange={place.setScope}
            accessibilityLabel={SCOPE_LABEL[action]}
            role="radiogroup"
            wrap
          />
        </View>
      ) : null}
      {cover ? <Note>{cover}</Note> : null}
      {action === 'add' ? <PlaceMoney place={place} lines={lines} /> : null}
      <View style={{ gap: space[1] }}>
        <Note>{lines.told}</Note>
        {lines.notes.map((note) => (
          <Note key={note}>{note}</Note>
        ))}
        {action === 'add' ? <Note>{t.lessons.place.firstKept}</Note> : null}
      </View>
    </View>
  );
}
