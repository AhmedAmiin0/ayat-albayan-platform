import { ValueEditor } from '@/features/platform/settings/values/editors/ValueEditor';
import type { SheetValueProps } from './SheetValue.types';
import { useSheetValue } from './use-sheet-value';

/** Read-only keys show their value as text instead of an editor. */
export function SheetValue(props: SheetValueProps) {
  const { settingKey, ids, editable } = props;
  const { text, bounds } = useSheetValue(props);
  return (
    <>
      {editable ? (
        <ValueEditor settingKey={settingKey} ids={ids} sheet />
      ) : (
        <p className="text-base">{text}</p>
      )}
      {bounds && (
        <small id={ids.bounds} className="text-xs text-ink-3">
          {bounds}
        </small>
      )}
    </>
  );
}
