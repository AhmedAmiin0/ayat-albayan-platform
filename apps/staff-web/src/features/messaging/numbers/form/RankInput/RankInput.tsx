import { Field, Input, t } from '@ab/web-kit';
import { RANK_MAX, RANK_MIN } from '@/features/messaging/numbers/form/fallback-rank';
import type { RankInputProps } from './RankInput.types';

export function RankInput({ text, invalid, onText, onTouch }: RankInputProps) {
  const r = t.numbers.fallbackRank;
  return (
    <Field label={r.label} hint={r.hint} error={invalid ? r.invalid : undefined}>
      {(p) => (
        <Input
          {...p}
          type="number"
          inputMode="numeric"
          min={RANK_MIN}
          max={RANK_MAX}
          step={1}
          dir="ltr"
          className="max-w-36"
          value={text}
          onChange={(e) => onText(e.target.value)}
          onBlur={onTouch}
        />
      )}
    </Field>
  );
}
