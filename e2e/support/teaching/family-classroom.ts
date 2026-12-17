import { setSetting } from '../core/messages';
import { withSql } from '../core/schedule';

// Families join our classroom only on a platform lesson with family_meetings_in_app on
// (familyInClassroom, docs/71 Part 3); without both the portal card keeps the stored link.

let undo: (() => Promise<void>) | null = null;

async function setMode(teacherId: string, mode: string | null): Promise<void> {
  await withSql((sql) => sql`update public.teachers set meeting_mode = ${mode} where id = ${teacherId}`);
}

/** The lesson's teacher on our classroom and families let in; familyClassroomOff puts both back. */
export async function familyClassroomOn(lessonId: string): Promise<void> {
  const [row] = await withSql(
    (sql) => sql<{ id: string; mode: string | null }[]>`
    select t.id, t.meeting_mode as mode from public.teachers t
    join public.lessons l on l.teacher_id = t.id where l.id = ${lessonId}`,
  );
  if (!row) throw new Error('the lesson has no teacher');
  await setMode(row.id, 'platform');
  await setSetting('family_meetings_in_app', true);
  undo = async () => {
    await setMode(row.id, row.mode);
    await setSetting('family_meetings_in_app', false);
  };
}

export async function familyClassroomOff(): Promise<void> {
  await undo?.();
  undo = null;
}
