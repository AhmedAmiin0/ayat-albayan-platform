import { setSetting } from '../core/messages';
import { withSql } from '../core/schedule';
import { USERS } from '../core/users';

// What hr-reads.api.spec.ts asks the database beside the API. Every person is invented.

const PARTS = ['hr_enabled', 'hr_staff_file_enabled'] as const;

/** The module and its staff files. */
export async function turnStaffFiles(on: boolean): Promise<void> {
  for (const key of PARTS) await setSetting(key, on);
}

/** The e2e teacher, by the login of global setup. */
export const teacherOfLogin = (): Promise<string> =>
  withSql(async (sql) => {
    const [row] = await sql<{ id: string }[]>`select t.id from public.teachers t
      join auth.users u on u.id = t.profile_id where u.email = ${USERS.teacher.email}`;
    if (!row) throw new Error('the e2e teacher has no row');
    return row.id;
  });

/** How often the bell of the e2e admin told about staff papers, or about lessons in a leave. */
export const bellRung = (open: 'staff_papers' | 'leave_lessons'): Promise<number> =>
  withSql(async (sql) => {
    const rows = await sql`select 1 from public.push_notifications n
      join auth.users u on u.id = n.profile_id
      where u.email = ${USERS.admin.email} and n.data ->> 'open' = ${open}`;
    return rows.length;
  });

/** Takes the files away again: the invented person's and the e2e teacher's. */
export async function dropFiles(input: { name: string; department: string }): Promise<void> {
  const teacherId = await teacherOfLogin();
  await withSql(async (sql) => {
    const rows = await sql<{ id: string }[]>`select id from public.staff_members
      where own_name = ${input.name} or teacher_id = ${teacherId}`;
    const ids = rows.map(({ id }) => id);
    await sql`delete from public.staff_papers where member_id = any(${ids})`;
    await sql`delete from public.staff_contracts where member_id = any(${ids})`;
    await sql`delete from public.staff_members where id = any(${ids})`;
    await sql`delete from public.staff_departments where name = ${input.department}`;
  });
}
