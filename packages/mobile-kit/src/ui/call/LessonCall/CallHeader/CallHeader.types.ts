import type { CallPartProps } from '../LessonCall.types';

export interface CallHeaderProps extends CallPartProps {
  academy: string;
  live: string;
}
