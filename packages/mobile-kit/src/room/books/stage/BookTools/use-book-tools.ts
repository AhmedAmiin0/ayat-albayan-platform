import { useBookStatus, useBookTool, type BookTool } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { toolKindOf } from '../tool-kind';
import type { BookToolsProps } from './BookTools.types';

/**
 * The tool row for whoever may mark now (docs/78 artboard 1: highlight, mistake, tajweed, note,
 * eraser; a typed book's word marks, docs/74 Phase 2) and the highlighter's colours while picked.
 */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  const { tools, shown } = toolKindOf(status);
  const picked = shown(useBookTool(pen));
  return {
    items: tools.map((tool) => ({ value: tool, label: t.bookRoom.tools[tool] })),
    picked,
    pick: (tool: BookTool) => pen.pick(tool),
    colors: picked === 'highlight',
    watching: tools.length === 0,
  };
}
