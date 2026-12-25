import type { FamilyNoticeAsk } from './stand-in.types';

/**
 * What the family of the lesson's first student will read (docs/81 §5.7). A lesson of several
 * families sends each only the names of its own children, so one child stands for them here.
 */
export function familyNotice({ row, teacher, words, day, viewerTz }: FamilyNoticeAsk): string {
  const { name, tz } = row.lesson.students[0] ?? { name: '', tz: viewerTz };
  const { body } = (teacher.is_regular ? words.givenBack : words.notice).family;
  return body
    .replace('{student}', name)
    .replace('{day}', day(new Date(row.lesson.starts_at), tz))
    .replace('{teacher}', teacher.name);
}
