import type { PortalLessonFile } from '@ab/shared';
import type { Viewer } from '@ab/web-kit/portal/recordings/viewer/use-viewer';

export interface Props {
  studentId: string;
  file: PortalLessonFile;
  viewer: Viewer;
}
