// Lesson books (docs/74 «Library»): books.manage is the library (upload for others, assign,
// rename, disable); books.upload_own lets a teacher upload books only they see. Both are granted
// by the admin; no non-admin system role holds either by default.
export const BOOK_ROWS = [
  { key: 'books.manage', area: 'classroom', grants: [] },
  { key: 'books.upload_own', area: 'classroom', grants: [] },
] as const;
