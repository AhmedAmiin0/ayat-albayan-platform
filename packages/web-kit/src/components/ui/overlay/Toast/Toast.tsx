import { cn } from '@ab/web-kit/lib/utils';
import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import type { ToastProps } from './Toast.types';
import { useToast } from './use-toast';

/**
 * docs/07 §10 toast: role=status at the bottom inline-end. Info uses the inverse tokens with an
 * inverse-gold filled nuqta; error is danger-soft with a struck glyph and a lapis action.
 * Mount it only while there is something to say (one role=status on screen).
 */
export function Toast({
  message,
  onDismiss,
  action,
  tone = 'info',
  duration = 5000,
  className,
}: ToastProps) {
  const { error, onMouseEnter, onMouseLeave, onFocus, onBlur } = useToast({
    onDismiss,
    tone,
    duration,
  });
  return (
    <div
      role="status"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      className={cn(
        'fixed bottom-4 end-4 z-50 flex max-w-[min(460px,calc(100vw-2rem))] animate-toast-in items-center gap-3 rounded-lg py-2.5 ps-3.5 pe-2.5 text-sm',
        error
          ? 'bg-danger-soft text-ink shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--cinnabar)_40%,transparent)]'
          : 'bg-inverse text-on-inverse shadow-toast',
        className,
      )}
    >
      <NuqtaGlyph shape={error ? 'struck' : 'fill'} className={cn('size-[13px]', error ? 'text-danger' : 'text-inverse-gold')} />
      <span className="min-w-0 wrap-anywhere">{message}</span>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className={cn(
            'ms-auto min-h-11 sm:min-h-9 rounded-sm px-2 font-bold underline underline-offset-4',
            error ? 'text-lapis' : 'text-on-inverse',
          )}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
