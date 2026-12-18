import { z } from 'zod';

/** The book page's tools in the order the panel lists them (docs/74 «In the room»). */
export const BOOK_TOOLS = ['mistake', 'tajweed', 'note', 'erase', 'point'] as const;
export const bookTool = z.enum(BOOK_TOOLS);
export type BookTool = z.infer<typeof bookTool>;
