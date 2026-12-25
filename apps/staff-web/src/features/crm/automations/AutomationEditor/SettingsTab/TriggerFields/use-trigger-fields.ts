import { TRIGGER_KINDS } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { ChangeEvent } from 'react';
import { useTagOptions } from '@/features/crm/automations/api';
import { matchKindOf, matchOf, splitWords, tagOf, triggerOfKind, wordsOf } from './trigger-edit';
import type { TriggerFieldsProps } from './TriggerFields.types';

const w = t.crm.automations;
const NOT_READY = ['stage_changed', 'schedule'];
const kinds = TRIGGER_KINDS.map((k) => ({
  value: k,
  label: NOT_READY.includes(k) ? `${w.triggers[k]} · ${w.notReady}` : w.triggers[k],
}));
const matches = (['first_ever', 'any', 'has_word'] as const).map((value) => ({
  value,
  label: w.messageMatch[value],
}));

export function useTriggerFields({ trigger, onChange }: TriggerFieldsProps) {
  return {
    kind: trigger?.kind ?? '',
    kinds,
    notReady: NOT_READY,
    setKind: (kind: string) => onChange(triggerOfKind(kind)),
    tags: useTagOptions(),
    tag: tagOf(trigger),
    setTag: (tag: string) => onChange({ kind: 'tag_added', tag_id: tag }),
    matches,
    match: matchKindOf(trigger),
    setMatch: (kind: string) => onChange({ kind: 'message', match: matchOf(kind) }),
    words: wordsOf(trigger),
    setWords: (e: ChangeEvent<HTMLInputElement>) =>
      onChange({ kind: 'message', match: { kind: 'has_word', words: splitWords(e.target.value) } }),
  };
}
