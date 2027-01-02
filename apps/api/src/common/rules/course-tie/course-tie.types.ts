/** The flows course_tie knows (migration 20261230000120). */
export type CourseFlow = 'stop' | 'change' | 'pause' | 'cancel';

export interface TieQuery {
  subscriptionId: string;
  flow: CourseFlow;
}
