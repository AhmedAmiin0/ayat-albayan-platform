import { Button, FormAlert, RadioChips, t } from '@ab/web-kit';
import { coverText, SCOPE_LEGEND, SCOPES } from './place-choices.helpers';
import type { PlaceChoicesProps } from './PlaceChoices.types';
import { PlaceMoney } from './PlaceMoney';

/** Which lessons, how they count, and who hears of it. */
export function PlaceChoices({ action, place, refusal }: PlaceChoicesProps) {
  const { lines } = place;
  if (refusal)
    return (
      <div className="grid gap-2">
        <FormAlert>{refusal}</FormAlert>
        <Button type="button" variant="secondary" onClick={place.retryPreview}>
          {t.common.retry}
        </Button>
      </div>
    );
  if (!lines) return <p className="text-xs text-ink-3">{t.common.loading}</p>;
  return (
    <div className="grid gap-5">
      {place.canRepeat && (
        <RadioChips
          name="place-scope"
          legend={SCOPE_LEGEND[action]}
          options={SCOPES}
          value={place.scope}
          onChange={place.setScope}
          disabled={place.isSaving}
        />
      )}
      <p aria-live="polite" className="text-sm text-ink-2">
        {coverText(place, lines)}
      </p>
      {action === 'add' && <PlaceMoney place={place} lines={lines} />}
      <div className="grid gap-1 text-sm text-ink-2">
        <p>{lines.told}</p>
        {lines.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
        {action === 'add' && <p>{t.lessons.place.firstKept}</p>}
      </div>
    </div>
  );
}
