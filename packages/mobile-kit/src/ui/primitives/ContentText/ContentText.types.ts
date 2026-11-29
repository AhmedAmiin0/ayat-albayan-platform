import type { ComponentProps } from 'react';
import type { AppText } from '../AppText';

export type ContentTextProps = ComponentProps<typeof AppText> & {
  /** The user-authored text whose first strong letter decides the side (usually the children). */
  source: string;
};
