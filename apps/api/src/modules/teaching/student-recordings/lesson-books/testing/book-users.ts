import { systemPermissionsOf, type Permission } from '@ab/catalog';
import type { PermissionResolver } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { OWNER_TEACHER } from './book.builder';

// The logins of the library's permission matrix (docs/74): an admin, a teacher the admin gave
// books.manage, a teacher granted books.upload_own (every teacher holds it since docs/78), a
// plain teacher, a guardian and an assistant.

export const LESSON_TEACHER = '7e000000-0000-4000-8000-000000000001';

export const BOOK_USERS = {
  admin: { id: 'ad-1', email: null, role: 'admin' },
  librarian: { id: 'li-1', email: null, role: 'teacher' },
  uploader: { id: 'up-1', email: null, role: 'teacher' },
  teacher: { id: 'te-1', email: null, role: 'teacher' },
  guardian: { id: 'gu-1', email: null, role: 'guardian' },
  assistant: { id: 'as-1', email: null, role: 'assistant' },
} satisfies Readonly<Record<string, AuthUser>>;
export type BookWho = keyof typeof BOOK_USERS;

/** A salesperson leads a meeting they created (docs/82); the library's matrix has none. */
export const SALES_USER: AuthUser = { id: 'sa-1', email: null, role: 'sales' };

/** An admin by a custom role that leaves out books.manage. */
export const LIMITED_ADMIN: AuthUser = { id: 'la-1', email: null, role: 'admin' };

/** The teachers row of each login; the admin and the guardian have none. */
export const TEACHER_OF: Readonly<Record<string, string>> = {
  'li-1': '7e000000-0000-4000-8000-0000000000cc',
  'up-1': OWNER_TEACHER,
  'te-1': LESSON_TEACHER,
};

const GRANTED: Readonly<Record<string, readonly Permission[]>> = {
  'li-1': ['books.manage'],
  'up-1': ['books.upload_own'],
};

const WITHHELD: Readonly<Record<string, readonly Permission[]>> = { 'la-1': ['books.manage'] };

/** The system role's permissions plus what the admin granted this login, less what was withheld. */
export const bookResolver: PermissionResolver = async (user) =>
  [...(user.role ? systemPermissionsOf(user.role) : []), ...(GRANTED[user.id] ?? [])].filter(
    (permission) => !WITHHELD[user.id]?.includes(permission),
  );
