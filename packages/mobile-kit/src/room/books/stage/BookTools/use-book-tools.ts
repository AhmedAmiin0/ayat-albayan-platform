import { toolsForBook, useBookStatus, useBookTool, type BookTool } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import type { BookToolsProps } from './BookTools.types';

/**
 * The tool row for whoever may mark now (docs/78 artboard 1: highlight, mistake, tajweed, note,
 * eraser) and the highlighter's colours while it is picked.
 */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  const picked = useBookTool(pen);
  const tools = toolsForBook(status);
  return {
    items: tools.map((tool) => ({ value: tool, label: t.bookRoom.tools[tool] })),
    picked,
    pick: (tool: BookTool) => pen.pick(tool),
    colors: picked === 'highlight',
    watching: tools.length === 0,
  };
}
