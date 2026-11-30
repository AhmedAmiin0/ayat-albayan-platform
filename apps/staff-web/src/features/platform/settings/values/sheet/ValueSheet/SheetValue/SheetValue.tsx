import { ValueEditor } from '@/features/platform/settings/values/editors/ValueEditor';
import type { SheetValueProps } from './SheetValue.types';
import { useSheetValue } from './use-sheet-value';

/** Read-only keys show their value as text instead of an editor. */
export function SheetValue(props: SheetValueProps) {
  const { text, bounds } = useSheetValue(props);
  return (
    <>
      {props.editable ? (
        <ValueEditor settingKey={props.settingKey} ids={props.ids} sheet />
      ) : (
        <p className="text-base">{text}</p>
      )}
      {bounds && (
        <small id={props.ids.bounds} className="text-xs text-ink-3">
          {bounds}
        </small>
      )}
    </>
  );
}
