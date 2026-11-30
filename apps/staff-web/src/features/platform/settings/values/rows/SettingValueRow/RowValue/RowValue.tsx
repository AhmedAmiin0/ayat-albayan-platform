import { t } from '@ab/web-kit';
import { ValueEditor } from '@/features/platform/settings/values/editors/ValueEditor';
import { OwnedValue } from '@/features/platform/settings/values/rows/OwnedValue';
import type { RowValueProps } from './RowValue.types';

/** An editor for an editable key, a link to the owning page for a module key, else text. */
export function RowValue({ settingKey, ids, editable, owned, moved, stored }: RowValueProps) {
  if (editable) return <ValueEditor settingKey={settingKey} ids={ids} />;
  if (owned) return <OwnedValue text={stored} group={owned} />;
  return (
    <span className="grid gap-0.5">
      <span className="text-sm text-ink">{stored}</span>
      {moved && <small className="text-xs text-ink-2">{t.settingsValues.moved}</small>}
    </span>
  );
}
