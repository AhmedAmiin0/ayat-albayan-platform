import type { FlowTeacher } from '../lesson-flow';

export interface GroupWorld {
  /** The child's private teacher. */
  own: FlowTeacher;
  /** The teacher of the group the child holds a seat in. */
  group: FlowTeacher;
  /** Never met the child. */
  stranger: FlowTeacher;
  child: string;
  lessons: {
    /** Private, with no rule behind it. */
    imported: string;
    /** Private, of a rule counted on the package. */
    onPackage: string;
    ofGroup: string;
    /** Private and running now, its report not written yet. */
    today: string;
  };
}

export interface ReportRow {
  lesson: string;
  child: string;
  /** The recited ranges of a sent report; without them it is a draft the teacher has begun. */
  segments?: Record<string, string | number>[];
}
