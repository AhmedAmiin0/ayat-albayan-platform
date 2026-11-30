import { RowMenu } from '@ab/web-kit';
import { ActionCell } from '@/features/platform/settings/values/cells/ActionCell';
import type { RowActionProps } from './RowAction.types';
import { useRowAction } from './use-row-action';

/** Save actions for an editable row; otherwise a menu, and only with settings.write. */
export function RowAction(props: RowActionProps) {
  const { canWrite, menuLabel, items } = useRowAction(props);
  if (props.editable) return <ActionCell settingKey={props.settingKey} />;
  if (!canWrite) return null;
  return <RowMenu label={menuLabel} items={items} />;
}
