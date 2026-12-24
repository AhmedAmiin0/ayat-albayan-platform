import { RadioChips, t } from '@ab/web-kit';
import type { ToneChoiceProps } from './ToneChoice.types';

/** The six avatar tones shown as swatches, picked by name (colour is never the only cue). */
export function ToneChoice({ tones, value, onChange }: ToneChoiceProps) {
  const SWATCH = 'inline-flex h-7 items-center rounded-full px-3 text-xs text-ink';
  return (
    <div className="grid gap-2">
      <p aria-hidden="true" className="flex flex-wrap gap-1.5">
        {tones.map((tone) => (
          <span key={tone.value} style={tone.style} className={SWATCH}>
            {tone.label}
          </span>
        ))}
      </p>
      <RadioChips
        name="tag-color"
        legend={t.crm.contacts.web.tags.color}
        options={tones}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
