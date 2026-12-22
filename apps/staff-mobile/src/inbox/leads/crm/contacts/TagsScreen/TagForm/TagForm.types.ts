import type { FilterPill } from '@ab/mobile-kit';

export interface TagFormProps {
  name: string;
  onName: (name: string) => void;
  tones: readonly FilterPill<string>[];
  tone: string;
  onTone: (tone: string) => void;
  /** Renaming one: save and cancel instead of create. */
  editing: boolean;
  onSave: () => void;
  onCancel: () => void;
  busy: boolean;
  error: string | null;
}
