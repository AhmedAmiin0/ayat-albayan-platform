import { FilterPills } from '../../../../ui';
import { roomWords } from '../../look';
import type { ToolPickerProps } from './ToolPicker.types';
import { useToolPicker } from './use-tool-picker';

/** One picked tool at a time, read out as a radio group. */
export function ToolPicker(props: ToolPickerProps) {
  const tools = useToolPicker(props);
  if (tools.items.length === 0) return null;
  return (
    <FilterPills
      items={tools.items}
      value={tools.picked}
      onChange={tools.pick}
      accessibilityLabel={roomWords(props.room).tools.title}
      role="radiogroup"
      wrap
    />
  );
}
