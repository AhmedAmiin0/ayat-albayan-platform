import { View } from 'react-native';
import { placeLines } from '@ab/client-core';
import { ErrorState, FilterPills, Note, space, t } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { SCOPE_LABEL, SCOPE_PILLS } from './place-choices.helpers';
import type { PlaceChoicesProps } from './PlaceChoices.types';
import { PlaceMoney } from './PlaceMoney';

/** Which lessons, how they count, and who hears of it. */
export function PlaceChoices({ action, place }: PlaceChoicesProps) {
  const { preview } = place;
  if (place.hasPreviewFailed) return <ErrorState onRetry={place.retryPreview} />;
  if (!preview) return <Note>{t.common.loading}</Note>;
  const lines = placeLines(t.lessons.place, { action, place, preview });
  return (
    <View style={{ gap: space[4] }}>
      {place.canRepeat ? (
        <View style={{ gap: space[2] }}>
          <SectionLabel>{SCOPE_LABEL[action]}</SectionLabel>
          <FilterPills
            items={SCOPE_PILLS}
            value={place.scope}
            onChange={place.setScope}
            accessibilityLabel={SCOPE_LABEL[action]}
            role="radiogroup"
            wrap
          />
          {lines.cover ? <Note>{lines.cover}</Note> : null}
        </View>
      ) : (
        <Note>{t.lessons.place.oneOnly}</Note>
      )}
      {action === 'add' ? <PlaceMoney place={place} line={lines.money} /> : null}
      <View style={{ gap: space[1] }}>
        <Note>{lines.told}</Note>
        {action === 'add' ? <Note>{t.lessons.place.firstKept}</Note> : null}
      </View>
    </View>
  );
}
