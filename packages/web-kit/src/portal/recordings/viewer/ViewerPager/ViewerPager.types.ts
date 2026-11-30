import type { ViewerPage } from '@ab/client-core';
import type { PortalLessonFile } from '@ab/shared';

export interface Props {
  page: ViewerPage<PortalLessonFile>;
  onGo: (file: PortalLessonFile) => void;
}

export interface GoTo {
  onGo: Props['onGo'];
  file: PortalLessonFile | null;
}
