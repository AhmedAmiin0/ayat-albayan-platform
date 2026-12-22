import { Button, Dialog, QueryState, t, TypedText } from '@ab/web-kit';
import type { ReadDialogProps } from './ReadDialog.types';
import { useReadDialog } from './use-read-dialog';

/**
 * A typed book's whole text as the room shows it, for the admin to read through before switching
 * it on for teachers (docs/74 Phase 2: seeded off until proofread).
 */
export function ReadDialog(props: ReadDialogProps) {
  const v = useReadDialog(props);
  return (
    <Dialog
      layout="center"
      title={v.title}
      onClose={props.onClose}
      hint={t.bookLibrary.typed.proofread}
      actions={
        <Button type="button" variant="ghost" onClick={props.onClose}>
          {t.bookLibrary.typed.close}
        </Button>
      }
    >
      <QueryState query={v.text}>{(data) => <TypedText book={data.book} />}</QueryState>
    </Dialog>
  );
}
