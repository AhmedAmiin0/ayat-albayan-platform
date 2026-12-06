import { ReadsList } from '@ab/web-kit/components/channel/reads/ReadsList';
import { ListSkeleton } from '@ab/web-kit/components/ui/display/ListSkeleton';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { Dialog } from '@ab/web-kit/components/ui/overlay/Dialog';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './ReadsDialog.types';
import { r } from './reads-dialog.helpers';
import { useReadsDialog } from './use-reads-dialog';

export function ReadsDialog({ refs, message, tz, now, onClose }: Props) {
  const { pending, failed, lists } = useReadsDialog({ refs, message, tz, now });
  return (
    <Dialog
      title={r.title}
      onClose={onClose}
      layout="center"
      actions={
        <Button type="button" variant="secondary" className="w-full" onClick={onClose}>
          {t.common.close}
        </Button>
      }
    >
      <div className="grid gap-4">
        {message.body && (
          <p className="rounded-md bg-sunk px-3 py-2 text-sm text-ink-2 line-clamp-3">
            {message.body}
          </p>
        )}
        {pending && <ListSkeleton />}
        {failed && <FormAlert>{r.failed}</FormAlert>}
        {lists && (
          <>
            <ReadsList title={r.read} read people={lists.read} />
            <ReadsList title={r.unread} read={false} people={lists.unread} />
          </>
        )}
      </div>
    </Dialog>
  );
}
