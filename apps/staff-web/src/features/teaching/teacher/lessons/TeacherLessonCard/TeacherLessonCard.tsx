import { type PlanAction, shownStatus } from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import { clockOf } from '@ab/time';
import { LessonReportLinks } from '@/features/reporting/reports';
import { LessonRings, StaffJoinButton } from '@/features/teaching/classroom';
import { LessonActions, studentNames } from '@/features/teaching/schedule';
import { useClock, useLessonStatusText, cn } from '@ab/web-kit';
import { TeacherCardHead } from '@/features/teaching/teacher/lessons/parts/TeacherCardHead';
import { TeacherLessonLead } from '@/features/teaching/teacher/lessons/parts/TeacherLessonLead';
import { TeacherLessonPeers } from '@/features/teaching/teacher/lessons/parts/TeacherLessonPeers';
import { teacherWord } from '@/features/teaching/teacher/lessons/parts/teacher-word';
import {
  useTeacherPlan,
  type TeacherPlan,
} from '@/features/teaching/teacher/lessons/parts/use-teacher-plan';

export interface TeacherLessonCardProps {
  lesson: LessonView;
  /** The teacher's zone: every time on the card is hers. */
  tz: string;
  /** Her profile link: a peer on a static lesson with no link of its own (R-LES-01, owner Q3). */
  fallbackLink: string | null;
  onDone: (message: string) => void;
  /** false in a list of cards (the week tab): the lead is drawn secondary (docs/07 §6). */
  leadFilled?: boolean;
}

/** The card draws the reports itself, one per student (docs/49 «Drawer rule»), never as a lead. */
const cardLead = (lead: PlanAction | null) => (lead === 'report' ? null : lead);

/** Rings call into our classroom while the lesson is on (docs/79 §2); the server gates the rest. */
const ringsShown = (plan: TeacherPlan): boolean => plan.way === 'room' && plan.phase === 'live';

/** One lesson for the teacher (R-TCH-03, R-SCH-08, docs/48); her own link replaces our room. */
export function TeacherLessonCard(props: TeacherLessonCardProps) {
  const { lesson, tz, fallbackLink, onDone, leadFilled = true } = props;
  const clock = useClock();
  const plan = useTeacherPlan(lesson);
  const status = useLessonStatusText().chip(shownStatus(lesson));
  const word = teacherWord(lesson, { now: plan.now, status });
  const room = plan.way === 'room';
  const lead = cardLead(plan.lead);
  return (
    <article
      aria-label={`${clockOf(new Date(lesson.starts_at), { tz, ...clock })} ${studentNames(lesson)}`}
      className={cn(
        'grid gap-3 border-b border-rule py-4',
        word.tone === 'act' && 'border-s-4 border-s-act ps-3',
      )}
    >
      <TeacherCardHead lesson={lesson} tz={tz} word={word} room={room} />
      {lead && (
        <TeacherLessonLead
          {...{ action: lead, lesson, plan, onDone }}
          look={{ filled: leadFilled, size: 'lg' }}
        />
      )}
      <LessonReportLinks
        lesson={lesson}
        role="teacher"
        size="lg"
        filled={plan.lead === 'report' && leadFilled}
      />
      {room && lead !== 'join' && <StaffJoinButton lesson={lesson} size="lg" variant="secondary" />}
      {ringsShown(plan) && <LessonRings lesson={lesson} />}
      <TeacherLessonPeers {...{ lesson, plan, tz, fallbackLink, onDone }} />
      <LessonActions lesson={lesson} onDone={onDone} size="lg" teacher />
    </article>
  );
}
