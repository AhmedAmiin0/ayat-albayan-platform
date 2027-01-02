import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import type { DialogHeaderProps } from './DialogHeader.types';
import { headerClasses } from './dialog-header.helpers';
import { GlyphTile } from './GlyphTile';

/**
 * The Dialog's title row: glyph tile, title, close button and description. On phones in a sheet
 * it is the top bar (under the notch, a hairline below it); the body scrolls under it.
 */
export function DialogHeader({
  title,
  titleId,
  descId,
  onClose,
  held = false,
  description,
  glyph,
  className,
}: DialogHeaderProps) {
  const c = headerClasses(Boolean(glyph));
  return (
    <div data-dialog-header className={cn(c.root, className)}>
      {glyph && <GlyphTile glyph={glyph} />}
      <h2 id={titleId} className={c.title}>
        {title}
      </h2>
      <IconButton
        label={t.common.close}
        data-dialog-close
        disabled={held}
        onClick={onClose}
        className={c.close}
      >
        <Icon name="x" />
      </IconButton>
      {description && (
        <div id={descId} className={c.description}>
          {description}
        </div>
      )}
    </div>
  );
}
