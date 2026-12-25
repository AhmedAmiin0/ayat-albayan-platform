import type { GenderRuleEditor } from '@ab/client-core';

export interface AllowMenDialogProps {
  editor: Pick<GenderRuleEditor, 'confirm' | 'stopAsking' | 'isSaving'>;
  /** The rule now, the rule after saving, and what changes with it. */
  lines: readonly string[];
}
