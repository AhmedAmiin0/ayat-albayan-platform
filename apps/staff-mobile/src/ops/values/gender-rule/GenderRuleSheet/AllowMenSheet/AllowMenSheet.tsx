import { AppText, Button, ButtonRow, Sheet, t, type, useTheme } from '@ab/mobile-kit';
import { RuleLines } from '@/ops/values/gender-rule/RuleLines';
import type { AllowMenSheetProps } from './AllowMenSheet.types';
import { AskLead } from './AskLead';

/** The second yes before men may teach girls: a calm question, not a warning. */
export function AllowMenSheet({ open, editor, lines }: AllowMenSheetProps) {
  const { color } = useTheme();
  return (
    <Sheet
      open={open}
      onClose={editor.stopAsking}
      testID="allow-men-sheet"
      label={t.genderRule.askTitle}
      title={t.genderRule.askTitle}
      scroll
    >
      <AskLead />
      <AppText
        accessibilityRole="header"
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
          color: color.ink,
        }}
      >
        {t.genderRule.whatChanges}
      </AppText>
      <RuleLines lines={lines} />
      <ButtonRow>
        <Button label={t.genderRule.askYes} busy={editor.isSaving} onPress={editor.confirm} />
        <Button variant="secondary" label={t.common.cancel} onPress={editor.stopAsking} />
      </ButtonRow>
    </Sheet>
  );
}
