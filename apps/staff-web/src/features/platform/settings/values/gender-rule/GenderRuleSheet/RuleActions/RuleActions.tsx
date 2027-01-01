import { Button, t } from '@ab/web-kit';
import type { RuleActionsProps } from './RuleActions.types';

/** Both rest until another answer than the saved one is picked. */
export function RuleActions({ editor }: RuleActionsProps) {
  const isResting = !editor.canSave || editor.isSaving;
  return (
    <>
      <Button variant="ghost" disabled={isResting} onClick={editor.reset}>
        {t.settingsValues.undo}
      </Button>
      <Button disabled={isResting} onClick={editor.submit}>
        {editor.isSaving ? t.settingsValues.saving : t.common.save}
      </Button>
    </>
  );
}
