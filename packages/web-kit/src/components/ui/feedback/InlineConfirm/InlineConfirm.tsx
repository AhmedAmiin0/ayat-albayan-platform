import { Button } from '@ab/web-kit/components/ui/form/Button';
import { ButtonRow } from '@ab/web-kit/components/ui/layout/button-row';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { InlineConfirmProps } from './InlineConfirm.types';

/**
 * One confirm step in place (docs/07 §9), the web twin of the phone kit's: the question, then
 * confirm first and cancel in one ButtonRow. The step that opens it moves focus here.
 */
export function InlineConfirm(p: InlineConfirmProps) {
  return (
    <div
      role="group"
      aria-label={p.message}
      className="grid gap-2 rounded-md border border-gold-soft bg-gold-wash p-3"
    >
      <p className="text-sm text-ink">{p.message}</p>
      <ButtonRow>
        <Button
          size="sm"
          variant={p.tone === 'danger' ? 'danger-quiet' : 'primary'}
          disabled={p.busy}
          onClick={p.onConfirm}
        >
          {p.confirmLabel ?? t.common.confirm}
        </Button>
        <Button size="sm" variant="secondary" onClick={p.onCancel}>
          {p.cancelLabel ?? t.common.cancel}
        </Button>
      </ButtonRow>
    </div>
  );
}
