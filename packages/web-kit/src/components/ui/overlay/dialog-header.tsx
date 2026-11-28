import type { Glyph, Tone } from '@ab/money';
import type { ReactNode } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { toneClass } from '@ab/web-kit/components/ui/display/status-chip';

export interface DialogHeaderProps {
  title: string;
  titleId: string;
  descId: string;
  onClose: () => void;
  description?: ReactNode;
  glyph?: { tone: Tone; shape: Glyph };
  /** The layout's phone classes: the sheet's top bar, or none for a compact confirm. */
  className?: string;
}

/**
 * The Dialog's title row: glyph tile, title, close button and description. On phones in a sheet
 * it is the top bar (under the notch, a hairline below it); the body scrolls under it.
 */
export function DialogHeader(props: DialogHeaderProps) {
  const { title, titleId, descId, onClose, description, glyph, className } = props;
  return (
    <div
      data-dialog-header
      className={cn(
        'grid shrink-0 items-start gap-x-3.5 gap-y-1',
        // Phones: the glyph tile shares the first row with the close button, the title gets
        // the full width under them (docs/07 §6 Dialog, phone crop).
        'grid-cols-[minmax(0,1fr)_auto]',
        glyph && 'sm:grid-cols-[auto_minmax(0,1fr)_auto]',
        className,
      )}
    >
      {glyph && (
        <span
          className={cn(
            'mt-1.5 grid size-10 place-items-center rounded-full max-sm:col-start-1 max-sm:row-start-1',
            toneClass[glyph.tone],
          )}
        >
          <NuqtaGlyph shape={glyph.shape} className="size-[18px]" />
        </span>
      )}
      <h2
        id={titleId}
        className={cn(
          'font-display text-[22px] font-bold leading-normal sm:text-[27px]',
          glyph && 'max-sm:col-span-full max-sm:row-start-2',
        )}
      >
        {title}
      </h2>
      <IconButton
        label={t.common.close}
        data-dialog-close
        onClick={onClose}
        className={cn('mt-0.5', glyph && 'max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-self-end')}
      >
        <Icon name="x" />
      </IconButton>
      {description && (
        <div id={descId} className={cn('col-span-full text-body text-ink-2', glyph && 'sm:col-start-2')}>
          {description}
        </div>
      )}
    </div>
  );
}
