import type { ChannelRecorder } from '@ab/mobile-kit';
import type { LessonResourceView } from '@ab/shared';

export interface LessonResourcesProps {
  /** The lesson the materials belong to (the panel's next lesson). */
  lessonId: string;
}

export interface LessonResourcesView {
  items: LessonResourceView[];
  busy: boolean;
  error: string | null;
  notice: string | null;
  /** The phone's pickers that exist: a PDF, a photo. */
  pickPdf: (() => void) | null;
  pickPhoto: (() => void) | null;
  addVoice: (note: ChannelRecorder['stop']) => void;
  onLinkAdded: () => void;
}
