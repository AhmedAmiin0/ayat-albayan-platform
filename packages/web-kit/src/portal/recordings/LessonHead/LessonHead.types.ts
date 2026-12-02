import type { PortalLessonAssets, PortalStudent } from '@ab/shared';

export interface Props {
  view: PortalLessonAssets;
  student: Pick<PortalStudent, 'name' | 'tz'>;
  /** h1 on the lesson's own page, h2 in the recordings tab. */
  level: 1 | 2;
}
