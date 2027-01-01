import type { GenderRuleEditor } from '@ab/client-core';

export interface RuleActionsProps {
  editor: Pick<GenderRuleEditor, 'canSave' | 'isSaving' | 'submit' | 'reset'>;
}
