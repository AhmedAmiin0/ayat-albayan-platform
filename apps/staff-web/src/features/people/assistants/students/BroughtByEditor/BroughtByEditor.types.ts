import type { AssistantRow } from '@ab/client-core';

export interface BroughtByEditorProps {
  value: string;
  setPick: (id: string) => void;
  options: readonly AssistantRow[];
  day: string;
  setDay: (day: string) => void;
  changed: boolean;
  pending: boolean;
  submit: () => void;
  saved: boolean;
}
