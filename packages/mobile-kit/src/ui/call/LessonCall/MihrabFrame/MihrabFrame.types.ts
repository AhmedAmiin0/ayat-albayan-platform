import type { CallPartProps } from '../LessonCall.types';

export interface MihrabFrameProps extends CallPartProps {
  letter: string;
  /** 1 on the board's height; less on a shorter screen (`archFit`). */
  fit: number;
}
