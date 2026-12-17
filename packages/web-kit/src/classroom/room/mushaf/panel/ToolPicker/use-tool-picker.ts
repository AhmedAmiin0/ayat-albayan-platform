import { toolsFor, useMushafStatus, useMushafTool } from '@ab/client-core/mushaf';
import type { ToolPickerProps } from './ToolPicker.types';

/** The tools this viewer may use now; they go away when a student's permission is taken back. */
export function useToolPicker({ room, pen }: ToolPickerProps) {
  const status = useMushafStatus(room.mushaf);
  return { tools: toolsFor(status), picked: useMushafTool(pen) };
}
