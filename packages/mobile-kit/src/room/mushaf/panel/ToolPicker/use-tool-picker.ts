import {
  MUSHAF_TOOLS,
  toolsFor,
  useMushafStatus,
  useMushafTool,
  type MushafTool,
} from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import type { ToolPickerProps } from './ToolPicker.types';

/**
 * Every tool once this viewer has any: those her role may not use stay in view, disabled, so a
 * student sees that marking is the teacher's; they all go when her permission is taken back.
 */
export function useToolPicker({ room, pen }: ToolPickerProps) {
  const allowed = toolsFor(useMushafStatus(room.mushaf));
  const shown = allowed.length > 0 ? MUSHAF_TOOLS : [];
  return {
    items: shown.map((tool) => ({
      value: tool,
      label: t.mushaf.tools[tool],
      disabled: !allowed.includes(tool),
    })),
    picked: useMushafTool(pen),
    pick: (tool: MushafTool) => pen.pick(tool),
  };
}
