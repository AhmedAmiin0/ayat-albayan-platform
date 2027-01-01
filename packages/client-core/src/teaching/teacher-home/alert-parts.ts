import { lessonWhenAt } from '@ab/shared';
import type { LessonView } from '@ab/schedule';
import { clockOf, type ClockOptions } from '@ab/time';
import { missingReports } from '../group-report';
import type { LessonChange } from './lesson-changes';
import type { TodayAlert } from './today-alerts';

// Never shows money or another teacher.

export type ChangeText = 'cancelledTeacher' | 'cancelledAdmin' | 'movedTo' | 'movedFrom' | 'movedAway';
export type AlertText = 'soon' | 'confirm' | 'report' | 'bell' | ChangeText;
export type AlertAction = 'open' | 'report' | 'read';

export interface AlertParts {
  text: AlertText;
  vars: Record<string, string>;
  /** A second line: the reason she may read, or the bell row's body. */
  detail: string | null;
  action: AlertAction;
}

export interface PartsOptions {
  clock: ClockOptions;
  /** The lesson's student names, as the app writes them. */
  names: (lesson: LessonView) => string;
}

type Lesson = Exclude<TodayAlert, { kind: 'bell' }>;

const MOVE_RULES: readonly (readonly [ChangeText, (c: LessonChange) => boolean])[] = [
  ['cancelledTeacher', (c) => c.who === 'teacher'],
  ['cancelledAdmin', (c) => c.who === 'admin'],
  ['movedTo', (c) => c.to !== null],
  ['movedFrom', (c) => c.from !== null],
];

const changeText = (c: LessonChange): ChangeText =>
  MOVE_RULES.find(([, holds]) => holds(c))?.[0] ?? 'movedAway';

const when = (iso: string | null, clock: ClockOptions): string =>
  iso === null ? '' : lessonWhenAt(new Date(iso), clock);

function lessonVars(a: Lesson, o: PartsOptions): Record<string, string> {
  return { names: o.names(a.lesson), time: clockOf(new Date(a.lesson.starts_at), o.clock) };
}

/** Once one student's report is sent, only the students still waiting are named. */
function reportVars(a: Extract<Lesson, { kind: 'report' }>, o: PartsOptions) {
  const missing = missingReports(a.lesson);
  const students = missing.length > 0 ? missing : a.lesson.students;
  return { ...lessonVars({ ...a, lesson: { ...a.lesson, students } }, o), stage: a.stage };
}

type Build<K extends TodayAlert['kind']> = (
  a: Extract<TodayAlert, { kind: K }>,
  o: PartsOptions,
) => AlertParts;

const BUILD: { [K in TodayAlert['kind']]: Build<K> } = {
  soon: (a, o) => ({
    text: 'soon',
    vars: { ...lessonVars(a, o), minutes: String(a.minutes) },
    detail: null,
    action: 'open',
  }),
  confirm: (a, o) => ({ text: 'confirm', vars: lessonVars(a, o), detail: null, action: 'open' }),
  changed: (a, o) => ({
    text: changeText(a.change),
    vars: {
      ...lessonVars(a, o),
      to: when(a.change.to, o.clock),
      from: when(a.change.from, o.clock),
    },
    detail: a.change.reason,
    action: 'open',
  }),
  report: (a, o) => ({
    text: 'report',
    vars: reportVars(a, o),
    detail: null,
    action: 'report',
  }),
  bell: (a) => ({ text: 'bell', vars: { title: a.item.title }, detail: a.item.body, action: 'read' }),
};

/** The row's template, values, second line and action. */
export function alertParts(alert: TodayAlert, o: PartsOptions): AlertParts {
  const build = BUILD[alert.kind] as Build<TodayAlert['kind']>;
  return build(alert, o);
}
