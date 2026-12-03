import {
  isEditableValueKey,
  SETTING_DEFAULTS,
  VALUE_CONFIRM,
  type SettingKey,
  type SettingMeta,
} from '@ab/settings';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { formatAt } from '@/ops/activity/activity-format';
import { DevKey } from './DevKey';
import { sameValue } from '@/ops/values/lib/value-draft';
import { boundsOf, valueText } from '@/ops/values/lib/value-text';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import type { ClockCycle } from '@ab/time';

interface SheetNotesProps {
  valueKey: SettingKey;
  /** The value GET /settings holds now. */
  saved: unknown;
  editable: boolean;
  canWrite: boolean;
  meta: SettingMeta | undefined;
  /** Only for an editable, changed value. */
  onReset: () => void;
}

/** Includes who and when if GET /config/meta names them. */
function changedLine(meta: SettingMeta, cycle: ClockCycle, tz: string): string {
  const at = formatAt(meta.updatedAt, cycle, tz);
  const c = t.config;
  return meta.updatedByName
    ? c.changedBy.replace('{at}', at).replace('{name}', meta.updatedByName)
    : c.changed.replace('{at}', at);
}

/** Why a value has no editor: owned by a module page, or a multi-field value (both on the web). */
function readOnlyWhy(key: SettingKey, canWrite: boolean): string | undefined {
  if (!isEditableValueKey(key)) return t.mobileValues.owned;
  return canWrite ? t.mobileValues.editOnWeb : undefined;
}

function tagOf(key: SettingKey): string | undefined {
  const kind = VALUE_CONFIRM[key];
  if (!kind) return undefined;
  return kind === 'typed' ? t.settingsValues.tags.deletes : t.settingsValues.tags.confirm;
}

/** What the editor's state decides: why read-only, bounds, the default and whether reset shows. */
function editorNotes({ valueKey, saved, editable, canWrite }: SheetNotesProps) {
  const fallback = SETTING_DEFAULTS[valueKey];
  return {
    why: editable ? undefined : readOnlyWhy(valueKey, canWrite),
    bounds: editable ? boundsOf(valueKey) : undefined,
    fallback,
    canReset: editable && !sameValue(saved, fallback),
  };
}

/** Lines under the editor: why read-only, bounds, default (+ reset), last change, tag, key. */
export function SheetNotes(props: SheetNotesProps) {
  const { valueKey, meta, onReset } = props;
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { why, bounds, fallback, canReset } = editorNotes(props);
  const tag = tagOf(valueKey);
  return (
    <>
      {why ? <Note>{why}</Note> : null}
      {bounds ? <Note>{bounds}</Note> : null}
      <Note>{t.mobileValues.defaultValue.replace('{value}', valueText(valueKey, fallback))}</Note>
      {canReset ? (
        <Button variant="secondary" label={t.settingsValues.resetDefault} onPress={onReset} />
      ) : null}
      {meta ? <Note>{changedLine(meta, cycle, tz)}</Note> : null}
      {tag ? <Note>{tag}</Note> : null}
      <DevKey settingKey={valueKey} />
    </>
  );
}

export function SheetNotice({ notice }: { notice: string | null }) {
  if (notice === null) return null;
  return notice === t.mobileValues.owned ? <Note>{notice}</Note> : <ErrorLine message={notice} />;
}
