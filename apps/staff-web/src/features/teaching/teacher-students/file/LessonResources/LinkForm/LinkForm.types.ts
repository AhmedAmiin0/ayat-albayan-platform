import type { t } from '@ab/web-kit';
import type { SubmitEvent } from 'react';

export interface LinkFormProps {
  lessonId: string;
  onAdded: () => void;
}

export interface LinkFormView {
  /** The words this block reads (ar.json / en.json). */
  words: typeof t.teacherLessonPanel.resources;
  title: string;
  setTitle: (title: string) => void;
  url: string;
  setUrl: (url: string) => void;
  pending: boolean;
  error: string | null;
  submit: (e: SubmitEvent) => void;
}
