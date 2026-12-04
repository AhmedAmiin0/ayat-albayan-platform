import type { AssistantView } from '@ab/schedule';

export interface AssistantsSectionProps {
  studentId: string;
}

export interface AssistantRowProps {
  assistant: AssistantView;
  /** Null when the viewer may not remove assistants. */
  onRemove: ((profileId: string) => void) | null;
  busy: boolean;
}
