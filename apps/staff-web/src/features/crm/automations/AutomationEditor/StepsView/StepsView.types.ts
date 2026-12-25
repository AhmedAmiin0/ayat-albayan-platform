import type { PublishProblem } from '@ab/shared';
import type { EditorDraft } from '@/features/crm/automations/AutomationEditor/AutomationEditor.types';

export interface StepsViewProps {
  draft: EditorDraft;
  problems: PublishProblem[];
  narrow: boolean;
}
