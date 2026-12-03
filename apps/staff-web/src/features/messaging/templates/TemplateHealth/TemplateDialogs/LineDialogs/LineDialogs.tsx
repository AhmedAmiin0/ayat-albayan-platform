import { otherLine } from '@/features/messaging/templates/api';
import { MoveLineDialog } from '@/features/messaging/templates/lines/MoveLineDialog';
import { SubmitTemplateDialog } from '@/features/messaging/templates/numbers/SubmitTemplateDialog';
import type { LineDialogsProps } from './LineDialogs.types';

/** Submitting to a line and moving to the other line, each behind its explicit confirm. */
export function LineDialogs({ h }: LineDialogsProps) {
  const { a, lines } = h;
  return (
    <>
      {a.submitting && (
        <SubmitTemplateDialog
          template={a.submitting}
          phone={lines.phones[a.submitting.line]}
          facts={lines.factsOf(a.submitting.line)}
          busy={a.submit.isPending}
          onConfirm={() => a.submitting && a.submit.mutate(a.submitting.key)}
          onClose={() => a.setSubmitting(null)}
        />
      )}
      {a.moving && (
        <MoveLineDialog
          template={a.moving}
          target={lines.factsOf(otherLine(a.moving.line))}
          busy={a.move.isPending}
          onConfirm={() =>
            a.moving && a.move.mutate({ key: a.moving.key, line: otherLine(a.moving.line) })
          }
          onClose={() => a.setMoving(null)}
        />
      )}
    </>
  );
}
