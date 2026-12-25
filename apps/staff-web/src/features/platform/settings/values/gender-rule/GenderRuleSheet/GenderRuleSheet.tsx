import { Dialog, t } from '@ab/web-kit';
import { RuleValue } from '@/features/platform/settings/values/gender-rule/RuleValue';
import { AllowMenDialog } from './AllowMenDialog';
import type { GenderRuleSheetProps } from './GenderRuleSheet.types';
import { RuleActions } from './RuleActions';
import { RuleAnswers } from './RuleAnswers';
import { useGenderRuleSheet } from './use-gender-rule-sheet';

/** The rule's own editor: beside the values, and the bottom sheet of the other rows on a phone. */
export function GenderRuleSheet(props: GenderRuleSheetProps) {
  const { layout, lastChange, editor, lines, asked, refused } = useGenderRuleSheet(props);
  return (
    <Dialog
      layout={layout}
      title={t.genderRule.name}
      onClose={props.onClose}
      hint={lastChange}
      actions={props.view.may_change && <RuleActions editor={editor} />}
    >
      {props.view.may_change ? (
        <RuleAnswers editor={editor} lines={lines} refused={refused} />
      ) : (
        <RuleValue view={props.view} />
      )}
      {editor.isAsking && <AllowMenDialog editor={editor} lines={asked} />}
    </Dialog>
  );
}
