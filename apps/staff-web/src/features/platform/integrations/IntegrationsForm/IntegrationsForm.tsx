import { ConfirmSwitchDialog, Button, FormAlert, StickyBar, t } from '@ab/web-kit';
import { IntegrationGroup } from '@/features/platform/integrations/rows/IntegrationGroup';
import type { IntegrationsFormProps } from './IntegrationsForm.types';
import { useIntegrationsForm } from './use-integrations-form';

/** Secrets save row by row; the plain values save together from the bar that stays in view. */
export function IntegrationsForm(props: IntegrationsFormProps) {
  const f = useIntegrationsForm(props);
  return (
    <>
      {f.groups.map(({ group, rows }) => (
        <IntegrationGroup
          key={group}
          group={group}
          items={rows}
          draft={f.draft}
          invalid={f.invalid}
          onDraft={f.onDraft}
          onNote={props.onNote}
        />
      ))}
      {f.confirming && (
        <ConfirmSwitchDialog
          title={t.integrations.allowListEmptyTitle}
          description={t.integrations.allowListEmptyConfirm}
          yes={t.integrations.allowListEmptyYes}
          onYes={() => f.save.mutate(f.changes)}
          onClose={f.close}
          pending={f.save.isPending}
          failed={f.save.isError}
        />
      )}
      <StickyBar>
        {f.save.isError && !f.confirming && <FormAlert>{t.common.error}</FormAlert>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-3">{t.integrations.clearHint}</p>
          <Button
            type="button"
            variant="secondary"
            disabled={f.save.isPending || !f.hasChanges}
            onClick={f.submit}
          >
            {f.save.isPending ? t.common.saving : t.integrations.saveValues}
          </Button>
        </div>
      </StickyBar>
    </>
  );
}
