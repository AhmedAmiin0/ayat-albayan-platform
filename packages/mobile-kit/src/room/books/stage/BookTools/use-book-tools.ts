import {
  toolsForBook,
  typedToolOf,
  typedToolsForBook,
  useBookLetters,
  useBookStatus,
  useBookTool,
  type BookTool,
} from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import type { BookToolsProps } from './BookTools.types';

/** A typed book marks words: no highlighter, no pointer, its own hints (docs/74 Phase 2). */
const KIND = {
  pdf: {
    tools: toolsForBook,
    shown: (tool: BookTool): BookTool => tool,
    hint: t.bookRoom.hint,
    studentHint: t.bookRoom.studentHint,
  },
  typed: {
    tools: typedToolsForBook,
    // A tool left from a PDF page shows, and taps, as a mistake (typedToolOf).
    shown: typedToolOf,
    hint: t.bookRoom.typed.hint,
    studentHint: t.bookRoom.typed.studentHint,
  },
} as const;

/** The open book's kind of tools, and whether it is typed (its letters switch). */
function kindOf(status: ReturnType<typeof useBookStatus>) {
  const typed = status.book?.typed === true;
  const kind = KIND[typed ? 'typed' : 'pdf'];
  const tools = kind.tools(status);
  const hint = status.leads ? kind.hint : kind.studentHint;
  return { tools, hint, shown: kind.shown, letters: typed && tools.length > 0 };
}

/**
 * The tool row for whoever may mark now (docs/78 artboard 1: highlight, mistake, tajweed, note,
 * eraser), the highlighter's colours while it is picked, and the leader's permission switch.
 */
export function useBookTools({ room, pen }: BookToolsProps) {
  const status = useBookStatus(room.store);
  const { tools, hint, shown, letters } = kindOf(status);
  const picked = shown(useBookTool(pen));
  const { color } = useTheme();
  const watching = tools.length === 0;
  return {
    note: { fontSize: type.size.xs, color: color.ink2 },
    items: tools.map((tool) => ({ value: tool, label: t.bookRoom.tools[tool] })),
    picked,
    pick: (tool: BookTool) => pen.pick(tool),
    colors: picked === 'highlight' && !watching,
    leads: status.leads,
    hint,
    watching,
    letters,
    lettersOn: useBookLetters(pen),
    setLetters: (on: boolean) => pen.setLetters(on),
    studentPerm: status.studentPerm,
    allow: (on: boolean) => room.store.setStudentPerm(on),
  };
}
