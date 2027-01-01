import { Sheet, t } from '@ab/mobile-kit';
import { AllowMenSheet } from './AllowMenSheet';
import type { GenderRuleSheetProps } from './GenderRuleSheet.types';
import { RuleContent } from './RuleContent';
import { RuleWaiting } from './RuleWaiting';
import { useGenderRuleSheet } from './use-gender-rule-sheet';

/** The rule's own editor, beside the table: its answers, and the second question after them. */
export function GenderRuleSheet(props: GenderRuleSheetProps) {
  const sheet = useGenderRuleSheet(props);
  return (
    <>
      <Sheet
        open={sheet.shown === 'answers'}
        onClose={sheet.close}
        testID="gender-rule-sheet"
        label={t.genderRule.name}
        title={t.genderRule.name}
        scroll
      >
        {sheet.isRead ? (
          <RuleContent {...sheet.content} editor={sheet.editor} />
        ) : (
          <RuleWaiting hasFailed={sheet.hasFailed} onRetry={sheet.retry} />
        )}
      </Sheet>
      <AllowMenSheet open={sheet.shown === 'question'} editor={sheet.editor} lines={sheet.asked} />
    </>
  );
}
