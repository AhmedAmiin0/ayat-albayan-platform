import { ConfirmSwitchDialog, FormAlert, t } from '@ab/web-kit';
import { NumberFormDialog } from '@/features/messaging/numbers/form/NumberFormDialog';
import type { NumberActionsProps } from './NumberActions.types';
import { NumberButtons } from './NumberButtons';
import { useNumberActions } from './use-number-actions';

/**
 * A number's buttons (numbers.manage only): edit, enable / disable, make / unset default (enabled
 * numbers only), and delete, offered only once the number is disabled. Whatever changes which
 * number a role sends from (turning off or unsetting a default, making one) and delete are asked
 * first.
 */
export function NumberActions({ view }: NumberActionsProps) {
  const n = useNumberActions({ view });
  return (
    <div className="grid gap-2">
      <NumberButtons
        view={view}
        pending={n.patching}
        onEdit={() => n.edit(true)}
        onToggle={n.toggle}
        onAsk={n.ask}
        onDelete={() => n.setDeleting(true)}
      />
      {n.rowError && <FormAlert>{n.rowError}</FormAlert>}
      {n.asking && (
        <ConfirmSwitchDialog
          title={view.label}
          description={n.asking.text}
          yes={t.common.confirm}
          onYes={n.setLater(n.asking.body)}
          onClose={n.closeAsk}
          pending={n.patching}
          failed={false}
        >
          {n.askError && <FormAlert className="mt-3">{n.askError}</FormAlert>}
        </ConfirmSwitchDialog>
      )}
      {n.editing && <NumberFormDialog view={view} onClose={() => n.edit(false)} />}
      {n.deleting && (
        <ConfirmSwitchDialog
          title={t.numbers.actions.delete}
          description={t.numbers.actions.deleteConfirm}
          yes={t.numbers.actions.delete}
          onYes={n.remove}
          onClose={() => n.setDeleting(false)}
          pending={n.removing}
          failed={false}
        >
          {n.removeError && <FormAlert className="mt-3">{n.removeError}</FormAlert>}
        </ConfirmSwitchDialog>
      )}
    </div>
  );
}
