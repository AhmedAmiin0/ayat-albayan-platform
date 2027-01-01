import { placeLines } from '@ab/client-core';
import { Button, FormAlert, RadioChips, t } from '@ab/web-kit';
import { SCOPE_LEGEND, SCOPES } from './place-choices.helpers';
import type { PlaceChoicesProps } from './PlaceChoices.types';
import { PlaceMoney } from './PlaceMoney';

/** Which lessons, how they count, and who hears of it. */
export function PlaceChoices({ action, place }: PlaceChoicesProps) {
  const { preview } = place;
  if (place.hasPreviewFailed)
    return (
      <div className="grid gap-2">
        <FormAlert>{t.lessons.place.previewFailed}</FormAlert>
        <Button type="button" variant="secondary" onClick={place.retryPreview}>
          {t.common.retry}
        </Button>
      </div>
    );
  if (!preview) return <p className="text-xs text-ink-3">{t.common.loading}</p>;
  const lines = placeLines(t.lessons.place, { action, place, preview });
  return (
    <div className="grid gap-5">
      {place.canRepeat ? (
        <div className="grid gap-2">
          <RadioChips
            name="place-scope"
            legend={SCOPE_LEGEND[action]}
            options={SCOPES}
            value={place.scope}
            onChange={place.setScope}
          />
          <p aria-live="polite" className="text-sm text-ink-2">
            {lines.cover}
          </p>
        </div>
      ) : (
        <p className="text-sm text-ink-2">{t.lessons.place.oneOnly}</p>
      )}
      {action === 'add' && <PlaceMoney place={place} line={lines.money} />}
      <div className="grid gap-1 text-sm text-ink-2">
        <p>{lines.told}</p>
        {action === 'add' && <p>{t.lessons.place.firstKept}</p>}
      </div>
    </div>
  );
}
