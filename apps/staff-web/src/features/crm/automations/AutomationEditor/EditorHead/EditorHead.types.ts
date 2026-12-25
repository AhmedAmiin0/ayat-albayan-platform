import type { AutomationDetail } from '@ab/shared';

export interface EditorHeadWrites {
  onSave: () => void;
  onPublish: () => void;
  onSwitch: (on: boolean) => void;
  busy: boolean;
  notice: string | null;
  error: string | null;
}

export interface EditorHeadProps {
  detail: AutomationDetail;
  writes: EditorHeadWrites;
  dirty: boolean;
  onTest: () => void;
}
