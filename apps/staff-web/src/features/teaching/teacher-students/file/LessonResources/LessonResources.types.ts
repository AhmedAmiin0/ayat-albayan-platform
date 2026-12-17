import type { t } from '@ab/web-kit';
import type { ChannelFileToSend } from '@ab/client-core';
import type { LessonResourceView } from '@ab/shared';

export interface LessonResourcesProps {
  /** The lesson the materials belong to (the one picked in the panel). */
  lessonId: string;
}

export interface LessonResourcesView {
  /** The words this block reads (ar.json / en.json). */
  words: typeof t.teacherLessonPanel.resources;
  headingId: string;
  items: LessonResourceView[];
  loading: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;
  /** The file types the bucket takes, for the picker. */
  accept: string;
  addFile: (file: File) => void;
  /** A recorded voice note (the kit recorder's note). */
  addVoice: (note: ChannelFileToSend) => void;
  onLinkAdded: () => void;
}
