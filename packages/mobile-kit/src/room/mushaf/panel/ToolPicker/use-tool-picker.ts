import {
  toolsFor,
  useMushafStatus,
  useMushafTool,
  type MushafTool,
} from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import type { ToolPickerProps } from './ToolPicker.types';

/** The tools this viewer may use now; they go away when a student's permission is taken back. */
export function useToolPicker({ room, pen }: ToolPickerProps) {
  const status = useMushafStatus(room.mushaf);
  return {
    items: toolsFor(status).map((tool) => ({ value: tool, label: t.mushaf.tools[tool] })),
    picked: useMushafTool(pen),
    pick: (tool: MushafTool) => pen.pick(tool),
  };
}
