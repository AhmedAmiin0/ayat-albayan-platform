import type { LessonFileMedia } from '@ab/shared';
import type { ComponentType } from 'react';
import { ImageBody } from './ImageBody';
import { PdfView } from './PdfView';
import type { Shown } from './ViewerBody.types';

/** What the viewer draws per kind; a voice note never opens here, any other file is a download. */
export const BODY: Record<LessonFileMedia, ComponentType<Shown> | null> = {
  image: ImageBody,
  pdf: PdfView,
  audio: null,
  file: null,
};
