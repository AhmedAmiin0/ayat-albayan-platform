import postgres, { type Sql } from 'postgres';
import type { Tx } from '../core/rls';

// Rows for the hr-*.sql.spec.ts specs (docs/81-hr.md §4, §6), written as the owner role inside a
// rolled-back transaction. Every person here is invented.

export const STAFF_TABLES = [
  'staff_departments',
  'staff_members',
  'staff_contracts',
  'staff_paper_kinds',
  'staff_papers',
  'staff_opens',
] as const;

/** 'ok', else the constraint that refused the write or, from a trigger, its message. */
export const refusal = (tx: Tx, q: () => Promise<unknown>): Promise<string> =>
  tx.savepoint(q).then(
    () => 'ok',
    (e: unknown) =>
      e instanceof postgres.PostgresError ? (e.constraint_name ?? e.message) : 'error',
  );

const idIn = (rows: readonly { id: string }[]): string => {
  const [row] = rows;
  if (!row) throw new Error('row not written');
  return row.id;
};

interface NewTeacher {
  name: string;
  login?: string;
  phone?: string;
}

export async function teacher(tx: Tx, input: NewTeacher): Promise<string> {
  return idIn(
    await tx<{ id: string }[]>`insert into public.teachers
        (display_name_ar, gender, profile_id, phone_e164)
      values (${input.name}, 'female', ${input.login ?? null}, ${input.phone ?? null})
      returning id`,
  );
}

export const giveLogin = (tx: Tx, input: { teacher: string; login: string | null }) =>
  tx`update public.teachers set profile_id = ${input.login} where id = ${input.teacher}`;

interface StaffLinks {
  teacher?: string;
  login?: string;
  manager?: string;
}

/** A linked person; without a teacher or a login it needs ownStaff. */
export async function staff(tx: Tx, links: StaffLinks): Promise<string> {
  return idIn(
    await tx<{ id: string }[]>`insert into public.staff_members (teacher_id, profile_id, manager_id)
      values (${links.teacher ?? null}, ${links.login ?? null}, ${links.manager ?? null})
      returning id`,
  );
}

/** A person with neither a teacher nor a login: the row carries the name. */
export async function ownStaff(tx: Tx | Sql, name: string, manager?: string): Promise<string> {
  return idIn(
    await tx<{ id: string }[]>`insert into public.staff_members (own_name, manager_id)
      values (${name}, ${manager ?? null}) returning id`,
  );
}

export const leads = (tx: Tx | Sql, input: { member: string; by: string | null }) =>
  tx`update public.staff_members set manager_id = ${input.by} where id = ${input.member}`;

export async function department(tx: Tx, name: string, leader?: string): Promise<string> {
  return idIn(
    await tx<{ id: string }[]>`insert into public.staff_departments (name, leader_id)
      values (${name}, ${leader ?? null}) returning id`,
  );
}

export const joins = (tx: Tx, input: { member: string; department: string }) =>
  tx`update public.staff_members set department_id = ${input.department}
    where id = ${input.member}`;

interface PersonOnFile {
  teacher: string | null;
  login: string | null;
  name: string | null;
  phone: string | null;
}

/** Who the row says the person is: the two links, or the name and phone it carries itself. */
export async function onFile(tx: Tx, member: string): Promise<PersonOnFile> {
  const [row] = await tx<PersonOnFile[]>`select teacher_id as teacher, profile_id as login,
      own_name as name, own_phone_e164 as phone
    from public.staff_members where id = ${member}`;
  if (!row) throw new Error('staff member missing');
  return row;
}
