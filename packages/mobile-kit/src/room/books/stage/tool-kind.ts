import {
  toolsForBook,
  typedToolOf,
  typedToolsForBook,
  type BookStatus,
  type BookTool,
} from '@ab/client-core/books';
import { t } from '../../../lib/i18n/i18n';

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

/** The open book's tools, its hint for this viewer, and whether it shows the letters switch. */
export function toolKindOf(status: BookStatus) {
  const typed = status.book?.typed === true;
  const kind = KIND[typed ? 'typed' : 'pdf'];
  const tools = kind.tools(status);
  const hint = status.leads ? kind.hint : kind.studentHint;
  return { tools, hint, shown: kind.shown, letters: typed && tools.length > 0 };
}
