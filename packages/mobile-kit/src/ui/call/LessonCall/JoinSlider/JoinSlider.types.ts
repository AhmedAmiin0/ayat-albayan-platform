import type { CallPartProps, LessonCallWords } from '../LessonCall.types';
import type { EndSign, TextDir } from './join-slider.schemas';

export interface JoinSliderProps extends CallPartProps {
  dir: TextDir;
  words: Pick<LessonCallWords, 'slide' | 'slideHint' | 'answer'>;
  onAnswer: () => void;
}

/** Where the slide goes and how far the knob can travel (pt; 0 until the track is measured). */
export interface SlideReach {
  sign: EndSign;
  travel: number;
}

export interface SlidePanInput extends SlideReach {
  onAnswer: () => void;
}
