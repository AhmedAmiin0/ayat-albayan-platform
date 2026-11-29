import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { CustomDialogsProps } from '@/features/platform/custom-config/CustomDialogs/CustomDialogs.types';

export function CustomDeleteDialog({ custom }: CustomDialogsProps) {
  const c = t.config.custom;
  const { deleting, remove } = custom;
  if (!deleting) return null;
  return (
    <Dialog
      compact
      title={c.delete}
      onClose={custom.closeDelete}
      actions={
        <>
          <Button variant="ghost" data-autofocus onClick={custom.closeDelete}>
            {t.common.cancel}
          </Button>
          <Button
            variant="danger"
            disabled={remove.isPending}
            onClick={() => remove.mutate(deleting.key)}
          >
            {c.deleteYes}
          </Button>
        </>
      }
    >
      <p>{c.deleteConfirm.replace('{key}', deleting.key)}</p>
      {remove.isError && <FormAlert className="mt-3">{t.common.error}</FormAlert>}
    </Dialog>
  );
}
