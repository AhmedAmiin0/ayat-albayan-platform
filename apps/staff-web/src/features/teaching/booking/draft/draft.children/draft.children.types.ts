import type { Gender } from '@ab/catalog';
import type { StudentLabel } from '@ab/shared';

/** A picked student; `gender` where the page that opened the wizard knew it (the profile). */
export interface DraftStudent extends StudentLabel {
  gender?: Gender | null | undefined;
}
