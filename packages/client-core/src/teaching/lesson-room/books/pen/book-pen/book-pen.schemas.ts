import { z } from 'zod';

/** The book page's tools in the order the panel lists them (docs/74, docs/78 artboard 1). */
export const BOOK_TOOLS = ['highlight', 'mistake', 'tajweed', 'note', 'erase', 'point'] as const;
export const bookTool = z.enum(BOOK_TOOLS);
export type BookTool = z.infer<typeof bookTool>;
