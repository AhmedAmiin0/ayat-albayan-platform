import {
  genderRuleQuery,
  genderRuleSaveError,
  ruleAnswer,
  ruleLines,
  useGenderRuleEditor,
} from '@ab/client-core';
import type { GenderRuleView } from '@ab/settings';
import { useQuery } from '@tanstack/react-query';
import { call, t } from '@ab/mobile-kit';
import { useOneSheet } from '@/ops/values/hooks/use-one-sheet';
import type { GenderRuleSheetProps, RuleStep } from './GenderRuleSheet.types';
import { NOT_READ } from './gender-rule-sheet.helpers';

const words = t.genderRule;

export function useGenderRuleSheet({ open, onClose, onSaved }: GenderRuleSheetProps) {
  const rule = useQuery(genderRuleQuery(call));
  const view = rule.data ?? NOT_READ;
  const saved = (now: GenderRuleView) => {
    editor.reset();
    onSaved(now);
  };
  const editor = useGenderRuleEditor({ call, view, onSaved: saved });
  const { chosen, error, isAsking, isSaving } = editor;
  // Closed on its way to the server, the answer stays: opened again, the sheet says if it failed.
  const close = () => {
    if (!isSaving) editor.reset();
    onClose();
  };
  const lines = ruleLines({ view, chosen, words });
  // Of two answers, a save refused as changed meanwhile finds the chosen one already standing.
  const refusal = { on: chosen, words, failed: t.mobileValues.saveFailed };
  const step: RuleStep = isAsking ? 'question' : 'answers';
  return {
    shown: useOneSheet(open ? step : null),
    isRead: rule.data !== undefined,
    hasFailed: rule.isError,
    retry: () => void rule.refetch(),
    close,
    editor,
    content: {
      view,
      lines,
      refused: error === null ? null : genderRuleSaveError(error, refusal),
    },
    asked: [
      words.answerNow.replace('{value}', ruleAnswer(view.on, words)),
      words.answerNext.replace('{value}', ruleAnswer(chosen, words)),
      ...lines,
    ],
  };
}
