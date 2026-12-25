import type { AutomationDetail, AutomationDraft, AutomationStep, StepKind } from '@ab/shared';
import type { InsertAt } from '@/features/crm/automations/tree';

export interface AutomationEditorProps {
  id: string;
}

export type EditorTab = 'steps' | 'runs' | 'settings';

/** The editor's working copy: the server's draft until the person changes it. */
export interface EditorDraft {
  draft: AutomationDraft | null;
  dirty: boolean;
  change: (next: AutomationDraft) => void;
  reset: () => void;
  pickedKey: string | null;
  pick: (key: string | null) => void;
  picked: AutomationStep | null;
  add: (at: InsertAt, kind: StepKind) => void;
  replace: (step: AutomationStep) => void;
  remove: (key: string) => void;
}

export interface EditorWritesInput {
  detail: AutomationDetail | undefined;
  draft: EditorDraft;
}
