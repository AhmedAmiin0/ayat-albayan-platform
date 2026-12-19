// Lesson books (docs/74 «Library»): books.manage is the library (upload for others, assign,
// rename, disable); books.upload_own lets a teacher upload books only they see, held by every
// teacher by default so a PDF can be added during the lesson (docs/78 Part 1).
export const BOOK_ROWS = [
  { key: 'books.manage', area: 'classroom', grants: [] },
  { key: 'books.upload_own', area: 'classroom', grants: ['teacher'] },
] as const;
