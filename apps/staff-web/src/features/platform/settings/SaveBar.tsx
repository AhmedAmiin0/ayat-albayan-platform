import { Button, FormAlert, StickyBar, t } from '@ab/web-kit';
import type { SettingsFormState } from './registry-form/use-settings-form';

/** The one save for every registry field; the switches save on their own. */
export function SaveBar({ state }: { state: SettingsFormState }) {
  return (
    <StickyBar>
      {state.failed && <FormAlert>{t.common.error}</FormAlert>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-3">{t.settings.saveBar}</p>
        <Button type="button" disabled={state.saving} onClick={state.submit}>
          {state.saving ? t.common.saving : t.common.save}
        </Button>
      </div>
    </StickyBar>
  );
}
