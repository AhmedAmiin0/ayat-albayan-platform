import type { GenderRuleEditor } from '@ab/client-core';

export interface RuleAnswersProps {
  editor: Pick<GenderRuleEditor, 'chosen' | 'choose' | 'isSaving'>;
  /** What the picked answer changes. */
  lines: readonly string[];
  /** Why the last save was refused. */
  refused: string | null;
}
