import { Button, ConfirmSwitchDialog, FormAlert, t } from '@ab/web-kit';
import { MetaAppFormDialog } from '@/features/messaging/numbers/meta-apps/MetaAppFormDialog';
import type { MetaAppActionsProps } from './MetaAppActions.types';
import { useMetaAppActions } from './use-meta-app-actions';

/**
 * Edit and delete; delete asks first, is off while numbers are linked, and a 409 (a number linked
 * meanwhile) stays in the dialog, in words.
 */
export function MetaAppActions({ view }: MetaAppActionsProps) {
  const a = useMetaAppActions(view);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" onClick={a.startEditing}>
        {t.metaApps.actions.edit}
      </Button>
      <Button
        size="sm"
        variant="danger-quiet"
        aria-label={a.deleteLabel}
        aria-describedby={a.describedBy}
        disabled={a.inUse}
        onClick={a.startDeleting}
      >
        {t.metaApps.actions.delete}
      </Button>
      {a.inUse && (
        <p id={a.hintId} className="text-xs text-ink-2">
          {t.metaApps.errors.meta_app_in_use}
        </p>
      )}
      {a.editing && <MetaAppFormDialog view={view} onClose={a.stopEditing} />}
      {a.deleting && (
        <ConfirmSwitchDialog
          title={view.label}
          description={t.metaApps.actions.deleteConfirm}
          yes={t.metaApps.actions.delete}
          onYes={a.remove}
          onClose={a.stopDeleting}
          pending={a.removing}
          failed={false}
        >
          {a.removeError && <FormAlert className="mt-3">{a.removeError}</FormAlert>}
        </ConfirmSwitchDialog>
      )}
    </div>
  );
}
