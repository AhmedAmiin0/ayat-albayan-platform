import { isolateLtr } from '@ab/web-kit/components/ui/display/Ltr';
import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { cn } from '@ab/web-kit/lib/utils';
import { bringIntoView } from './bring-into-view';
import type { FormAlertProps } from './FormAlert.types';

/** Form-level inline alert (docs/07 §10): danger-soft, inset danger ring, struck glyph. */
export function FormAlert({ children, className }: FormAlertProps) {
  return (
    <p
      ref={bringIntoView}
      role="alert"
      className={cn(
        'flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2.5 text-sm text-ink shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--cinnabar)_35%,transparent)]',
        className,
      )}
    >
      <NuqtaGlyph shape="struck" className="mt-1 text-danger" />
      <span>{typeof children === 'string' ? isolateLtr(children) : children}</span>
    </p>
  );
}
