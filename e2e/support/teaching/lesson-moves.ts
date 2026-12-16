import { createClient } from '@supabase/supabase-js';
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { seedTeacherRow, seedUser } from '../core/db';
import {
  addDays,
  resetAbrar,
  riyadh,
  seedFamily,
  setAvailability,
  withSql,
} from '../core/schedule';
import { USERS } from '../core/users';

// The real API and database around a teacher's moves and a family's reschedule request
// (docs/72 Part 7 items 1, 2): logins, tokens and the rows the specs read back.

const API = 'http://localhost:3100';
const DAY_MS = 86_400_000;
const env = (name: string) => process.env[name] ?? '';

async function tokenOf(email: string, password: string): Promise<string> {
  const client = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session.access_token;
}

export interface MovesWorld {
  teacherId: string;
  studentId: string;
  tokens: Record<'teacher' | 'otherTeacher' | 'guardian', string>;
}

/** Abrar works 08:00–23:00 Riyadh daily; a fresh family whose guardian has a portal login. */
export async function seedMovesWorld(tag: string): Promise<MovesWorld> {
  const teacherId = await resetAbrar();
  await setAvailability(
    teacherId,
    [0, 1, 2, 3, 4, 5, 6].map((d) => [d, '08:00', '23:00']),
  );
  const family = await seedFamily(`أسرة النقل ${tag}`, [`طالب النقل ${tag}`]);
  const pw = 'Moves-e2e-123';
  const login = { teacher: `mv-t-${tag}@e2e.local`, guardian: `mv-g-${tag}@e2e.local` };
  const other = await seedUser({
    email: login.teacher,
    password: pw,
    role: 'teacher',
    fullName: 'معلمة أخرى',
  });
  await seedTeacherRow(other, `معلمة أخرى ${tag}`);
  const guardian = await seedUser({
    email: login.guardian,
    password: pw,
    role: 'guardian',
    fullName: 'ولي الأمر',
  });
  await withSql(
    (sql) => sql`
    update public.guardians set profile_id = ${guardian} where id = ${family.guardianId}`,
  );
  const tokens = {
    teacher: await tokenOf(USERS.teacher.email, USERS.teacher.password),
    otherTeacher: await tokenOf(login.teacher, pw),
    guardian: await tokenOf(login.guardian, pw),
  };
  return { teacherId, studentId: family.studentIds[0] ?? '', tokens };
}

/** An instant `days` from today at a Riyadh wall time. */
export function riyadhIn(days: number, time: string): Date {
  const today = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
  return riyadh(addDays(today, days), time);
}

export const yesterday = (): Date => new Date(Date.now() - DAY_MS);

interface Post {
  path: string;
  token: string;
  body?: object;
}

export function post(request: APIRequestContext, input: Post): Promise<APIResponse> {
  return request.post(`${API}${input.path}`, {
    headers: { authorization: `Bearer ${input.token}` },
    data: input.body ?? {},
  });
}

export async function chargeableOf(lessonId: string): Promise<boolean | undefined> {
  return withSql(async (sql) => {
    const [row] = await sql<{ chargeable: boolean }[]>`
      select chargeable from public.lesson_students where lesson_id = ${lessonId}`;
    return row?.chargeable;
  });
}

interface RequestRow {
  id: string;
  status: string;
  note: string | null;
  decision_note: string | null;
}

export async function requestOf(lessonId: string): Promise<RequestRow | undefined> {
  return withSql(async (sql) => {
    const [row] = await sql<RequestRow[]>`
      select id, status, note, decision_note from public.lesson_proposals
      where lesson_id = ${lessonId} order by created_at desc limit 1`;
    return row;
  });
}

/** The outbox rows of one request, oldest first: [kind, accepted]. */
export async function requestEvents(requestId: string): Promise<[string, boolean | null][]> {
  return withSql(async (sql) => {
    const rows = await sql<{ kind: string; accepted: boolean | null }[]>`
      select kind, (payload->>'accepted')::boolean as accepted from public.domain_events
      where payload->>'request_id' = ${requestId} order by occurred_at, kind`;
    return rows.map((r) => [r.kind, r.accepted]);
  });
}
