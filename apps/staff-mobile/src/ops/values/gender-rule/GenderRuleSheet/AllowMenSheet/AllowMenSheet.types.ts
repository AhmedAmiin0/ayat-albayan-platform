import type { GenderRuleEditor } from '@ab/client-core';

export interface AllowMenSheetProps {
  open: boolean;
  editor: Pick<GenderRuleEditor, 'isSaving' | 'confirm' | 'stopAsking'>;
  /** What will happen: the rule now, the rule after, and what changes with it. */
  lines: readonly string[];
}
