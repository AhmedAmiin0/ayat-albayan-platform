import type { useAssistantsManager } from './use-assistants-manager';

export interface AssistantsManagerProps {
  studentId: string;
}

export type AssistantsManagerState = ReturnType<typeof useAssistantsManager>;
