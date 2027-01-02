import { seedUser } from '../core/db';
import { withSql } from '../core/schedule';

// The stand-in's login and a lesson that is running now, for classroom-live.stand-in.spec.ts.

interface Login {
  email: string;
  password: string;
}

/** An account for a teacher who was seeded without one. */
export async function giveLogin(
  teacher: { id: string; name: string },
  tag: string,
): Promise<Login> {
  const login = { email: `stand-in-${tag}@e2e.local`, password: 'Stand-in-e2e-123' };
  const profile = await seedUser({ ...login, role: 'teacher', fullName: teacher.name });
  await withSql(
    (sql) => sql`update public.teachers set profile_id = ${profile} where id = ${teacher.id}`,
  );
  return login;
}

/** The lesson that took this one's place runs now in our classroom, as this one would; its id. */
export const openNow = (lessonId: string): Promise<string> =>
  withSql(async (sql) => {
    await sql`update public.lessons
      set starts_at = now() - interval '5 minutes', ends_at = now() + interval '40 minutes',
          meeting_link = null
      where id = ${lessonId} or rescheduled_from_id = ${lessonId}`;
    const [row] = await sql<{ id: string }[]>`
      select id from public.lessons where rescheduled_from_id = ${lessonId}`;
    if (!row) throw new Error('nobody took the place of the lesson');
    return row.id;
  });
