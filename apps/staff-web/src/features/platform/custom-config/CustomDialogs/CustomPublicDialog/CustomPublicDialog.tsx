import { Button, Dialog, t } from '@ab/web-kit';
import type { CustomDialogsProps } from '@/features/platform/custom-config/CustomDialogs/CustomDialogs.types';

export function CustomPublicDialog({ custom }: CustomDialogsProps) {
  const p = t.settingsValues.customPublic;
  if (!custom.publicAsk) return null;
  return (
    <Dialog
      compact
      title={p.title}
      glyph={{ tone: 'neutral', shape: 'hollow' }}
      description={p.body}
      onClose={custom.cancelPublic}
      actions={
        <>
          <Button variant="secondary" data-autofocus onClick={custom.cancelPublic}>
            {t.common.cancel}
          </Button>
          <Button onClick={custom.confirmPublic}>{p.yes}</Button>
        </>
      }
    >
      {null}
    </Dialog>
  );
}
