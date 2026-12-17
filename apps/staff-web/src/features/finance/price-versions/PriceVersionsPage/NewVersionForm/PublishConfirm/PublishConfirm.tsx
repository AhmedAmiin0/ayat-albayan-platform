import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { PublishConfirmProps } from './PublishConfirm.types';

/**
 * Says who the new prices reach and lists every changed price before a version that can never
 * be changed goes out; a price moved by more than 30 % is flagged as a likely typo.
 */
export function PublishConfirm(props: PublishConfirmProps) {
  const { changes, busy, stale, failed, onConfirm, onBack } = props;
  const w = t.priceVersions;
  return (
    <Dialog
      compact
      title={w.confirmTitle}
      glyph={{ tone: 'act', shape: 'hollow' }}
      onClose={onBack}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onBack}>
            {t.common.back}
          </Button>
          <Button
            type="button"
            disabled={busy || stale}
            aria-busy={busy || undefined}
            onClick={onConfirm}
          >
            {busy ? w.publishing : w.publish}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <p className="text-body text-pretty text-ink">{w.confirmBody}</p>
        <p className="text-sm font-semibold text-ink">{w.changesTitle}</p>
        <ul className="grid gap-1 text-sm text-ink-2">
          {changes.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {changes.big && (
          <p className="rounded-md border border-act/25 bg-act-soft p-3 text-sm text-ink">
            {w.bigChange}
          </p>
        )}
        <p className="text-sm text-ink-2">{w.confirmFinal}</p>
        {stale && <FormAlert>{w.stale}</FormAlert>}
        {failed && <FormAlert>{w.error}</FormAlert>}
      </div>
    </Dialog>
  );
}
