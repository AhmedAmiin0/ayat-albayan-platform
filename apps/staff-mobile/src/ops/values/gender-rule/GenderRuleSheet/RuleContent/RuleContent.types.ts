import type { GenderRuleEditor } from '@ab/client-core';
import type { GenderRuleView } from '@ab/settings';

export interface RuleContentProps {
  view: GenderRuleView;
  editor: Pick<GenderRuleEditor, 'chosen' | 'choose' | 'canSave' | 'isSaving' | 'submit'>;
  /** What the picked answer changes. */
  lines: readonly string[];
  /** Why the last save was refused. */
  refused: string | null;
}
