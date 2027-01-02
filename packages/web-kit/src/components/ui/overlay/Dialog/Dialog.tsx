import { createPortal } from 'react-dom';
import { cn } from '@ab/web-kit/lib/utils';
import { DialogHeader } from '@ab/web-kit/components/ui/overlay/DialogHeader';
import { jadwalClass } from '@ab/web-kit/components/ui/layout/Page';
import type { DialogProps } from './Dialog.types';
import { useDialog } from './use-dialog';

/**
 * Accessible modal in a jadwal frame on the scrim (docs/07 §6 Dialog): role=dialog, aria-modal,
 * named by its title, focus trapped, Esc closes, focus returns on close. Render it conditionally.
 * On phones (< 640px) it is a full-screen sheet: the title bar stays on top, the
 * actions are a full-width bar at the bottom (primary on top, above the home indicator) and only
 * the body scrolls between them; `compact` confirms stay a floating card. From `sm` on a form is an
 * aside panel at the inline-end, `layout="center"` and compact the floating card.
 */
export function Dialog({
  title,
  onClose,
  held = false,
  children,
  description,
  glyph,
  actions,
  hint,
  className,
  ...layout
}: DialogProps) {
  const { l, ref, titleId, descId, footer } = useDialog({ onClose, actions, hint, ...layout });
  return createPortal(
    // Phones (< 640px): a full-screen sheet, no frame; title bar on top, actions bar at the bottom.
    <div className={l.overlay}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(jadwalClass, l.panel, className, l.phone)}
      >
        <DialogHeader
          {...{ title, titleId, descId, onClose, held, description, glyph }}
          className={l.header}
        />
        {/* Taller than the screen: only the body scrolls, title and actions stay in view. */}
        <div data-dialog-body className={cn(l.body, !footer && l.bodyAlone)}>
          {children}
        </div>
        {footer && (
          <div data-dialog-footer className={l.footer}>
            <div className={l.hint}>{hint}</div>
            <div className="flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row [&>*]:max-sm:min-h-11">{actions}</div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
