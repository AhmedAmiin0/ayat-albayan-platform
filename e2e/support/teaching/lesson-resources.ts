import type { APIRequestContext } from '@playwright/test';
import { seedUser } from '../core/db';
import { seedFamily, withSql } from '../core/schedule';
import { USERS } from '../core/users';
import { call, tokenOf, TAG } from '../sales/assistant-api';
import { PNG } from '../sales/sales-money';

// Lesson resources specs (docs/72 Part 7 item 5): a family with a portal login, the seeded
// teacher's id, and the teacher's sign → PUT → create of a picture. Nothing here is mocked.

const PASSWORD = 'Resources-e2e-123';

export interface Family {
  studentId: string;
  phone: string;
  token: string;
}

export interface ResourceList {
  items: { id: string; kind: string; title: string; url: string | null }[];
}

/**
 * A guardian (with a phone, as every guardian) with one student and a portal login. `tag` names the
 * family in Arabic; `slug` (ASCII) keeps the login's email valid.
 */
export async function familyWithLogin(tag: string, slug: string): Promise<Family> {
  const family = await seedFamily(`ولي أمر ${tag}`, [`طالب ${tag} ${TAG}`]);
  const email = `res-${slug}-${TAG}@e2e.local`;
  const user = { email, password: PASSWORD, role: 'guardian' as const, fullName: 'ولي أمر' };
  const login = await seedUser(user);
  const phone = await withSql(async (sql) => {
    const [g] = await sql<{ phone: string }[]>`update public.guardians set profile_id = ${login}
      where id = ${family.guardianId} returning phone_e164 as phone`;
    return g?.phone ?? '';
  });
  return { studentId: family.studentIds[0] ?? '', phone, token: await tokenOf(email, PASSWORD) };
}

export async function abrarTeacherId(): Promise<string> {
  return withSql(async (sql) => {
    const [t] = await sql<{ id: string }[]>`select t.id from public.teachers t
      join auth.users u on u.id = t.profile_id where u.email = ${USERS.teacher.email}`;
    return t?.id ?? '';
  });
}

/** The teacher signs a slot, PUTs the PNG and creates the file: the create answer. */
export async function uploadPicture(
  request: APIRequestContext,
  input: { token: string; lessonId: string },
) {
  const base = `/teachers/me/lessons/${input.lessonId}/resources`;
  const ask = { kind: 'file', mime: 'image/png', size: PNG.byteLength };
  const who = { token: input.token, method: 'POST' as const };
  const slot = await call<{ path: string; signed_url: string }>(request, {
    ...who,
    path: `${base}/upload-url`,
    body: ask,
  });
  if (slot.status !== 200) throw new Error(`upload-url ${slot.status}`);
  const headers = { 'content-type': 'image/png' };
  const put = await request.fetch(slot.body.signed_url, { method: 'PUT', data: PNG, headers });
  if (!put.ok()) throw new Error(`upload ${put.status()}`);
  const body = { ...ask, name: 'صفحة الحفظ.png', path: slot.body.path };
  const file = await call<{ id: string; title: string }>(request, { ...who, path: base, body });
  return { ...file, path: slot.body.path };
}
