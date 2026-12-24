import { createClient } from '@supabase/supabase-js';
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { seedTeacherRow, seedUser } from '../core/db';
import { seedFamily, seedLesson, withSql } from '../core/schedule';

// docs/72 Part 7 against the real API and database: a fresh teacher per spec (no clash with the
// shared e2e teacher's lessons), their own student, and a bearer token for API calls.

const API = 'http://localhost:3100';
const env = (name: string) => process.env[name] ?? '';
const PASSWORD = 'Lesson-flow-e2e-123';

export interface FlowTeacher {
  profileId: string;
  teacherId: string;
  token: string;
  studentId: string;
}

export async function tokenOf(email: string, password: string): Promise<string> {
  const client = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session.access_token;
}

/** A teacher login with a teachers row and one student assigned to them. */
export async function seedFlowTeacher(tag: string): Promise<FlowTeacher> {
  const email = `flow-${tag}@e2e.local`;
  const name = `معلمة ${tag}`;
  const profileId = await seedUser({ email, password: PASSWORD, role: 'teacher', fullName: name });
  const teacherId = await seedTeacherRow(profileId, name);
  const family = await seedFamily(`أم ${tag}`, [`طالبة ${tag}`]);
  const studentId = family.studentIds[0] ?? '';
  await withSql(
    (sql) => sql`update public.students set teacher_id = ${teacherId}, status = 'active'
    where id = ${studentId}`,
  );
  return { profileId, teacherId, studentId, token: await tokenOf(email, PASSWORD) };
}

/** A 30-minute lesson of the teacher's student starting `inMin` minutes from now. */
export const lessonIn = (t: FlowTeacher, inMin: number): Promise<string> =>
  seedLesson({
    teacherId: t.teacherId,
    studentId: t.studentId,
    startsAt: new Date(Date.now() + inMin * 60_000),
    minutes: 30,
  });

/** Gives the teacher's login a custom teacher role holding exactly these keys. */
export async function grantOnly(t: FlowTeacher, keys: readonly string[]): Promise<void> {
  await withSql(async (sql) => {
    const [role] = await sql<{ id: string }[]>`
      insert into public.roles (key, name_ar, base_role)
      values (${`flow-${t.teacherId.slice(0, 8)}`}, 'معلمة بلا دعوة الطلاب', 'teacher') returning id`;
    for (const key of keys)
      await sql`insert into public.role_permissions (role_id, permission) values (${role?.id ?? ''}, ${key})`;
    await sql`update public.profiles set role_id = ${role?.id ?? ''} where id = ${t.profileId}`;
  });
}

type Method = 'get' | 'post';
export const apiAs =
  (request: APIRequestContext, token: string) =>
  (method: Method, path: string, data?: object): Promise<APIResponse> =>
    request[method](`${API}${path}`, { headers: { authorization: `Bearer ${token}` }, data });

/** The cards of this type in the student's chat (channel_messages kind 'card'). */
export const cardsOf = (studentId: string, type: string) =>
  withSql(async (sql) => {
    const rows = await sql<{ card: { type: string; lesson_id?: string; meeting_id?: string } }[]>`
      select m.card from public.channel_messages m
      join public.student_channels c on c.id = m.channel_id
      where c.student_id = ${studentId} and m.kind = 'card' and m.card->>'type' = ${type}`;
    return rows.map((r) => r.card);
  });

/**
 * A lesson's domain event in the outbox: 'done', 'pending', or its last_error, so a card that never
 * comes shows why (handler errors are kept in the row, not logged).
 */
export const outboxOf = (kind: string, lessonId: string) =>
  withSql(async (sql) => {
    const [row] = await sql<{ processed_at: string | null; last_error: string | null }[]>`
      select processed_at, last_error from public.domain_events
      where kind = ${kind} and payload->>'lesson_id' = ${lessonId}`;
    return row?.last_error ?? (row?.processed_at ? 'done' : 'pending');
  });
