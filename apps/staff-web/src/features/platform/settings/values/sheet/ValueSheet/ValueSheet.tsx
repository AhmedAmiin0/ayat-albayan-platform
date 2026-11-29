import { DiscardDialog } from '@/components/settings/dialogs/DiscardDialog';
import { Button, Dialog, t } from '@ab/web-kit';
import { defaultForm, isModified } from '@/features/platform/settings/registry-form/row-form';
import { lastChangeText } from '@/features/platform/settings/values/cells/InfoCells';
import { ValueEditor } from '@/features/platform/settings/values/editors/ValueEditor';
import { ConflictNotice } from '@/features/platform/settings/values/conflicts/ConflictNotice';
import { ImpactNote } from '@/features/platform/settings/values/sheet/ImpactNote';
import { defaultText, valueText } from '@/features/platform/settings/values/lib/value-format';
import type { ValueSheetProps } from './ValueSheet.types';
import { useValueSheet } from './use-value-sheet';

const v = t.settingsValues;

const DISCARD_WORDS = {
  title: v.sheet.discardTitle,
  body: v.sheet.discardBody,
  discard: v.sheet.discard,
  keep: v.sheet.keep,
};

/** Phone editor (docs/26b §2); closing with an unsaved edit asks first; read-only has no editor. */
export function ValueSheet(props: ValueSheetProps) {
  const { settingKey } = props;
  const sheet = useValueSheet(props);
  const { api, clock, ids, words, status, editable, bounds, confirm, description } = sheet;
  const actions = editable ? (
    <>
      <Button variant="ghost" onClick={sheet.close}>
        {t.common.cancel}
      </Button>
      <Button disabled={status === 'saving'} onClick={sheet.save}>
        {status === 'saving' ? v.saving : v.sheet.save}
      </Button>
    </>
  ) : undefined;
  return (
    <Dialog
      layout="sheet"
      title={words.label}
      description={description}
      onClose={sheet.close}
      actions={actions}
    >
      <span id={ids.label} className="sr-only">
        {words.label}
      </span>
      <div className="grid gap-3">
        {editable ? (
          <ValueEditor settingKey={settingKey} ids={ids} sheet />
        ) : (
          <p className="text-base">{valueText(settingKey, api.settings[settingKey])}</p>
        )}
        {bounds && (
          <small id={ids.bounds} className="text-xs text-ink-3">
            {bounds}
          </small>
        )}
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
          {v.sheet.default.replace('{value}', defaultText(settingKey))}
          {editable && isModified(settingKey, api.settings) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => api.drafts.put(settingKey, defaultForm(settingKey))}
            >
              {v.resetDefault}
            </Button>
          )}
        </p>
        <p className="text-sm text-ink-2">
          {v.sheet.last.replace('{value}', lastChangeText(api.meta[settingKey], clock))}
        </p>
        {confirm && <ImpactNote settingKey={settingKey} />}
        <ConflictNotice settingKey={settingKey} />
        {status === 'moved' && <p className="text-sm text-ink-2">{v.moved}</p>}
        {status === 'saving' && (
          <span role="status" className="text-sm font-semibold text-ink-2">
            {v.saving}
          </span>
        )}
        <details className="text-xs text-ink-3">
          <summary className="min-h-11 cursor-pointer content-center">{v.sheet.dev}</summary>
          <bdi dir="ltr" className="font-mono">
            {settingKey}
          </bdi>
        </details>
      </div>
      {sheet.asking && (
        <DiscardDialog words={DISCARD_WORDS} onKeep={sheet.keep} onDiscard={sheet.discard} />
      )}
    </Dialog>
  );
}
