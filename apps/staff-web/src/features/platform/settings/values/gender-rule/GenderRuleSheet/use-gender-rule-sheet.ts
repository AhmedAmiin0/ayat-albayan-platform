import { genderRuleSaveError, ruleAnswer, ruleLines, useGenderRuleEditor } from '@ab/client-core';
import { call, t, useClock, usePhone } from '@ab/web-kit';
import { changedLine } from '@/features/platform/settings/registry-form/row-notes.helpers';
import { changeMeta } from '@/features/platform/settings/values/gender-rule/change-meta';
import type { GenderRuleSheetProps } from './GenderRuleSheet.types';

const words = t.genderRule;
const v = t.settingsValues;

export function useGenderRuleSheet({ view, onClose, onSaved }: GenderRuleSheetProps) {
  const editor = useGenderRuleEditor({ call, view, onSaved });
  const clock = useClock();
  const isPhone = usePhone();
  const { chosen, error, isSaving } = editor;
  const meta = changeMeta(view);
  const lines = ruleLines({ view, chosen, words });
  // Of two answers, a save refused as changed meanwhile finds the chosen one already standing.
  const refusal = { on: chosen, words, failed: v.saveError };
  return {
    layout: isPhone ? ('sheet' as const) : ('aside' as const),
    lastChange: meta ? changedLine(meta, clock) : v.never,
    editor,
    // Closed on its way to the server, a refused save would go unread.
    close: () => (isSaving ? undefined : onClose()),
    lines,
    asked: [
      words.answerNow.replace('{value}', ruleAnswer(view.on, words)),
      words.answerNext.replace('{value}', ruleAnswer(chosen, words)),
      ...lines,
    ],
    refused: error === null ? null : genderRuleSaveError(error, refusal),
  };
}
