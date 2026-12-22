import type { CSSProperties } from 'react';

export interface TagChip {
  id: string;
  name: string;
  style: CSSProperties;
  removeLabel: string;
}

export interface TagChipsProps {
  chips: readonly TagChip[];
  /** contacts.edit: each chip has its remove button. */
  removable: boolean;
  busy: boolean;
  onRemove: (tagId: string) => void;
}
