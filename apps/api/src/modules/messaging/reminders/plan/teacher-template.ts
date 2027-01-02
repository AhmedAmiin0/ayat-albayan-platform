import { teacherReminderMessage, type OutboundTemplate } from '@ab/shared';
import { storedLink } from '@/modules/teaching/lesson-links';
import { classroomUrl } from './reminders.links';
import { ownJoin, teacherReminderCrm, type TeacherLinks } from './teacher-lesson.crm';
import { teacherLessonV3 } from './teacher-lesson.v3';
import { teacherLessonV4 } from './teacher-lesson.v4';

// Which template the teacher's same-day reminder goes as: teacher_lesson_v4, else _v3, once its
// row is approved and the lesson's signed links were made (v4 also needs a usable stored link);
// else teacher_lesson_reminder(_meet) with the CRM's one-line {{2}} carrying the direct links.

interface TeacherTemplateInput {
  teacher: { display_name_ar: string; tz: string };
  /** As sentLinks gives it: meeting_link = the fixed link, our classroom (absolute) or null. */
  lesson: {
    id: string;
    starts_at: string;
    ends_at: string;
    meeting_link: string | null;
    students: { name: string; code?: string | null }[];
  };
  /** The web origin (firstWebOrigin); '' = no CRM values and no v3. */
  origin: string;
  links?: TeacherLinks;
  /** teacher_lesson_v3 is approved in the registry. */
  v3: boolean;
  /** teacher_lesson_v4 is approved in the registry. */
  v4?: boolean;
}

type Lesson = TeacherTemplateInput['lesson'];

/**
 * v4's Meet link: a static lesson's own usable link. sentLinks gives a platform lesson our
 * classroom or nothing, so it never has one.
 */
const storedOf = (lesson: Lesson, origin: string): string | null =>
  lesson.meeting_link === classroomUrl(origin, lesson.id) ? null : storedLink(lesson.meeting_link);

function v4Template(input: TeacherTemplateInput): OutboundTemplate | null {
  const { teacher, lesson, origin, links } = input;
  const ready = input.v4 === true && links !== undefined && origin !== '';
  if (!ready) return null;
  const stored = storedOf(lesson, origin);
  return teacherLessonV4({ teacher, lesson, students: lesson.students, links, stored });
}

function v3Template(input: TeacherTemplateInput): OutboundTemplate | null {
  const { teacher, lesson, origin, links } = input;
  const ready = input.v3 && links !== undefined && origin !== '';
  if (!ready) return null;
  const room = ownJoin(lesson, origin, links);
  return teacherLessonV3({ teacher, lesson, students: lesson.students, room, links });
}

function olderTemplate(input: TeacherTemplateInput): OutboundTemplate {
  const { teacher, lesson, origin, links } = input;
  const meta = teacherReminderMessage({
    names: lesson.students.map((s) => s.name),
    startsAt: new Date(lesson.starts_at),
    tz: teacher.tz,
    meetingLink: lesson.meeting_link && ownJoin(lesson, origin, links),
    teacherName: teacher.display_name_ar,
  });
  // The CRM's own teacher_lesson_reminder values beside Meta's (docs/19); null: Meta's only.
  const crm = teacherReminderCrm({ teacher, lesson, origin, links });
  return crm ? { ...meta, params: { ...meta.params, crm } } : meta;
}

type Version = (input: TeacherTemplateInput) => OutboundTemplate | null;

/** Newest first: each one answers null unless approved and complete. */
const VERSIONS: readonly Version[] = [v4Template, v3Template];

/** The newest approved and complete lesson template, else the older reminder (never nothing). */
export const teacherTemplate = (input: TeacherTemplateInput): OutboundTemplate =>
  VERSIONS.map((build) => build(input)).find((t) => t !== null) ?? olderTemplate(input);
