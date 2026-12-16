import type { MetaAppCheck } from '@ab/shared';
import type { StatusChipProps } from '@ab/web-kit';

export interface CheckResultProps {
  result: MetaAppCheck;
}

export type CheckChip = Pick<StatusChipProps, 'tone' | 'glyph' | 'label'>;

export interface TokenLines {
  type: string;
  chip: CheckChip;
  /** Never expires, or the expiry date in the viewer's zone. */
  expiry: string;
  scopes: readonly string[];
}

export interface NumberLine {
  id: string;
  label: string;
  chip: CheckChip;
}
