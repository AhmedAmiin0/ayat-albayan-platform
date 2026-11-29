import type { AcademySettings } from '@ab/settings';
import { useState } from 'react';
import { ConfirmSwitchDialog, Button, FormAlert, StatusChip, t } from '@ab/web-kit';
import { useGateSwitch } from './gate-api';

const s = t.templates.settings;

function chipOf(on: boolean, risky: boolean) {
  if (risky) return { tone: 'act', glyph: 'hollow' } as const;
  return on
    ? ({ tone: 'ok', glyph: 'fill' } as const)
    : ({ tone: 'neutral', glyph: 'struck' } as const);
}

/** The question before switching: ON says who is reached, OFF what stops (and what does not). */
const ask = (on: boolean) =>
  on
    ? { title: s.autoDisable, description: s.autoDisableConfirm, yes: s.autoDisableYes }
    : { title: s.autoEnable, description: s.autoEnableConfirm, yes: s.autoEnableYes };

/** The switch's words and button look while it is on or off. */
const viewOf = (on: boolean) =>
  on
    ? { label: s.autoOn, action: s.autoDisable, variant: 'danger-quiet' as const }
    : { label: s.autoOff, action: s.autoEnable, variant: 'secondary' as const };

/** OFF by default until the old Apps Script reminders stop (migration 162, docs/09 cut-over). */
export function AutoMessagesSwitch({ settings }: { settings: AcademySettings }) {
  const on = settings.auto_messages_enabled;
  // On before the cut-over is ticked: families may also get the old Apps Script reminder.
  const risky = on && !settings.crm_cutover_done;
  const chip = chipOf(on, risky);
  const view = viewOf(on);
  const [confirming, setConfirming] = useState(false);
  const save = useGateSwitch({ onSaved: () => setConfirming(false) });

  return (
    <div className="grid gap-3 border-t border-rule pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">{s.autoMessages}</span>
        <StatusChip {...chip} label={view.label} />
        <Button
          size="sm"
          variant={view.variant}
          disabled={save.isPending}
          onClick={() => {
            save.reset();
            setConfirming(true);
          }}
        >
          {view.action}
        </Button>
      </div>
      {risky && (
        <p className="border-s border-s-rule ps-3 text-xs font-semibold text-act">
          {s.autoCheckScript}
        </p>
      )}
      <p className="text-xs text-ink-3">{s.autoMessagesHint}</p>
      {save.isError && !confirming && <FormAlert>{t.common.error}</FormAlert>}
      {confirming && (
        <ConfirmSwitchDialog
          {...ask(on)}
          onYes={() => save.mutate({ auto: !on })}
          onClose={() => setConfirming(false)}
          pending={save.isPending}
          failed={save.isError}
        />
      )}
    </div>
  );
}
