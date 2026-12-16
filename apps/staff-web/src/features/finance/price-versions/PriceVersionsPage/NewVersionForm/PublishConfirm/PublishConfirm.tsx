import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { versionText } from '@/features/finance/price-versions/version-text';
import type { PublishConfirmProps } from './PublishConfirm.types';

/** Says who the new prices reach before a version that can never be changed goes out. */
export function PublishConfirm({ version, busy, failed, onConfirm, onBack }: PublishConfirmProps) {
  const w = t.priceVersions;
  return (
    <Dialog
      compact
      title={versionText(w.confirmTitle, version)}
      glyph={{ tone: 'act', shape: 'hollow' }}
      onClose={onBack}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onBack}>
            {t.common.back}
          </Button>
          <Button type="button" disabled={busy} aria-busy={busy || undefined} onClick={onConfirm}>
            {busy ? w.publishing : w.publish}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <p className="text-body text-pretty text-ink">{w.confirmBody}</p>
        <p className="text-sm text-ink-2">{w.confirmFinal}</p>
        {failed && <FormAlert>{w.error}</FormAlert>}
      </div>
    </Dialog>
  );
}
