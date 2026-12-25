import type { LessonFileMedia } from '@ab/shared';
import type { ComponentType } from 'react';
import { SaveFileButton } from '@ab/web-kit/portal/recordings/SaveFileButton';
import type { FileActionProps } from './FileRow.types';
import { OpenButton } from './OpenButton';

/** The button at the end of a file's row; a voice note plays in its row instead. */
export const FILE_ACTION: Record<LessonFileMedia, ComponentType<FileActionProps> | null> = {
  image: OpenButton,
  pdf: OpenButton,
  audio: null,
  file: SaveFileButton,
};
