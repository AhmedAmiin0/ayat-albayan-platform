import { toolsForBook, useBookStatus, useBookTool, type BookTool } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import type { BookToolsProps } from './BookTools.types';

/**
 * The tool row for whoever may mark now (docs/78 artboard 1: highlight, mistake, tajweed, note,
 * eraser), the highlighter's colours while it is picked, and the leader's permission switch.
 */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  const picked = useBookTool(pen);
  const tools = toolsForBook(status.canMark);
  const { color } = useTheme();
  return {
    note: { fontSize: type.size.xs, color: color.ink2 },
    items: tools.map((tool) => ({ value: tool, label: t.bookRoom.tools[tool] })),
    picked,
    pick: (tool: BookTool) => pen.pick(tool),
    colors: picked === 'highlight' && tools.length > 0,
    leads: status.leads,
    hint: status.leads ? t.bookRoom.hint : t.bookRoom.studentHint,
    watching: tools.length === 0,
    studentPerm: status.studentPerm,
    allow: (on: boolean) => room.store.setStudentPerm(on),
  };
}
