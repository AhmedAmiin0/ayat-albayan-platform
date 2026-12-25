import { pickRuleAnswer, ruleAnswerKey, ruleOptions } from '@ab/client-core';
import { View } from 'react-native';
import { Button, ErrorLine, FilterPills, t } from '@ab/mobile-kit';
import { RuleLines } from '@/ops/values/gender-rule/RuleLines';
import { RuleChange } from './RuleChange';
import { RuleReading } from './RuleReading';
import type { RuleContentProps } from './RuleContent.types';

/** The two answers, what the picked one changes, the last change and the save button. */
export function RuleContent({ view, editor, lines, refused }: RuleContentProps) {
  if (!view.may_change) return <RuleReading view={view} />;
  return (
    <>
      <FilterPills
        role="radiogroup"
        wrap
        accessibilityLabel={t.genderRule.name}
        items={ruleOptions(t.genderRule)}
        value={ruleAnswerKey(editor.chosen)}
        onChange={(answer) => pickRuleAnswer(editor, answer)}
      />
      <View accessibilityLiveRegion="polite">
        <RuleLines lines={lines} />
      </View>
      {refused === null ? null : <ErrorLine message={refused} />}
      <RuleChange changed={view.changed} />
      <Button
        label={editor.isSaving ? t.settingsValues.saving : t.common.save}
        busy={editor.isSaving}
        disabled={!editor.canSave}
        onPress={editor.submit}
      />
    </>
  );
}
