import type { NotificationRuleView } from '@ab/shared';
import { useClock } from '@ab/web-kit';
import {
  draftOf,
  draftResult,
  isDirty,
  type DraftResult,
  type RuleDraft,
} from '@/features/messaging/notification-rules/rule-draft';
import { numberName, useRules } from '@/features/messaging/notification-rules/rules-context';
import type { RuleFailure } from '@/features/messaging/notification-rules/rules-api';
import { useRuleSend } from './use-rule-send';

export interface SwitchInput {
  on: boolean;
  /** An essential row's OFF: the typed word (ESSENTIAL_OFF_TEXT). */
  confirmText?: string;
  /** After the save landed (closes the dialog). */
  onDone?: () => void;
}

export interface RuleRowState {
  rule: NotificationRuleView;
  draft: RuleDraft;
  set: (patch: Partial<RuleDraft>) => void;
  result: DraftResult;
  dirty: boolean;
  revert: () => void;
  /** One PATCH with only the changed fields (none if the draft does not parse); then onDone. */
  save: (onDone?: () => void) => void;
  /** The switch: one PATCH { enabled } (+ confirmText), saved at once. */
  setEnabled: (input: SwitchInput) => void;
  saving: boolean;
  failure: RuleFailure | null;
}

/** Drafts live in the shared RuleDrafts so a tab switch keeps them (docs/26b §3). */
export function useRuleRow(rule: NotificationRuleView): RuleRowState {
  const api = useRules();
  const edits = api.drafts.get(rule.key);
  const setEdits = (next: RuleDraft | null) => api.drafts.put(rule.key, next);
  const { send, failure, setFailure, saving } = useRuleSend(rule, () => setEdits(null));
  const draft = edits ?? draftOf(rule);
  const clock = useClock();
  const words = { rule, numberName: (id: string | null) => numberName(api.numbers, id), clock };
  const result = draftResult({ ...words, draft });
  return {
    rule,
    draft,
    set: (patch) => {
      const next = { ...draft, ...patch };
      setEdits(isDirty(draftResult({ ...words, draft: next })) ? next : null);
    },
    result,
    dirty: edits !== undefined && isDirty(result),
    revert: () => {
      setEdits(null);
      setFailure(null);
    },
    save: (onDone) => {
      if (result.ok && result.changes.length > 0) send(result.patch, onDone);
      else if (result.ok) onDone?.();
    },
    setEnabled: ({ on, confirmText, onDone }) =>
      send(confirmText === undefined ? { enabled: on } : { enabled: on, confirmText }, onDone),
    saving,
    failure,
  };
}
