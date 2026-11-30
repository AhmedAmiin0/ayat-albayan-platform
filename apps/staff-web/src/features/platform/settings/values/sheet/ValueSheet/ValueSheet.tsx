import { DiscardDialog } from '@/components/settings/dialogs/DiscardDialog';
import { Dialog, t } from '@ab/web-kit';
import { ConflictNotice } from '@/features/platform/settings/values/conflicts/ConflictNotice';
import { ImpactNote } from '@/features/platform/settings/values/sheet/ImpactNote';
import type { ValueSheetProps } from './ValueSheet.types';
import { SheetActions } from './SheetActions';
import { SheetFacts } from './SheetFacts';
import { SheetStatus } from './SheetStatus';
import { SheetValue } from './SheetValue';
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
  const { ids, words, status, editable } = sheet;
  return (
    <Dialog
      layout="sheet"
      title={words.label}
      description={sheet.description}
      onClose={sheet.close}
      actions={
        editable ? (
          <SheetActions saving={sheet.saving} onCancel={sheet.close} onSave={sheet.save} />
        ) : undefined
      }
    >
      <span id={ids.label} className="sr-only">
        {words.label}
      </span>
      <div className="grid gap-3">
        <SheetValue settingKey={settingKey} ids={ids} editable={editable} />
        <SheetFacts settingKey={settingKey} editable={editable} />
        {sheet.confirm && <ImpactNote settingKey={settingKey} />}
        <ConflictNotice settingKey={settingKey} />
        <SheetStatus status={status} />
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
