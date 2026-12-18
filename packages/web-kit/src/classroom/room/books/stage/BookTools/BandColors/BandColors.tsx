import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { BandColorsProps } from './BandColors.types';
import { useBandColors } from './use-band-colors';

/** Three colour dots, each a 44 px target with its name; the checked one has a ring and a tick. */
export function BandColors(props: BandColorsProps) {
  const b = useBandColors(props);
  return (
    <div className="flex flex-col gap-1">
      <span id={b.titleId} className="text-2xs text-ink-3">
        {t.bookRoom.colors.title}
      </span>
      <div role="radiogroup" aria-labelledby={b.titleId} className="flex gap-2">
        {b.colors.map((c) => (
          <Button
            key={c.c}
            type="button"
            variant="ghost"
            role="radio"
            aria-checked={c.checked}
            aria-label={c.label}
            data-testid={`band-color-${c.c}`}
            className="size-11 rounded-full p-0 aria-checked:ring-2 aria-checked:ring-lapis"
            onClick={() => props.pen.pickColor(c.c)}
          >
            <span
              aria-hidden="true"
              className={cn('size-7 rounded-full border border-rule-strong', c.swatch)}
            />
          </Button>
        ))}
      </div>
    </div>
  );
}
