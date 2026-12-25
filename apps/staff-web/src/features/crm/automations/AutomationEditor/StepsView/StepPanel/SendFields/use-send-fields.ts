import type { AutomationMessage } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { ChangeEvent } from 'react';
import { useTemplateOptions } from '@/features/crm/automations/api';
import type { SendFieldsProps } from './SendFields.types';
import { fallbackOf, messageOfKind, splitButtons } from './send-message';

const w = t.crm.automations;
const kinds = [
  { value: 'template', label: w.template },
  { value: 'text', label: w.text },
  { value: 'buttons', label: w.buttons },
];

export function useSendFields({ step, onChange }: SendFieldsProps) {
  const m = step.message;
  const set = (message: AutomationMessage) => onChange({ ...step, message });
  const value = (e: ChangeEvent<HTMLInputElement>) => e.target.value;
  return {
    kind: m.kind,
    kinds,
    setKind: (kind: string) => set(messageOfKind(kind, m)),
    templates: useTemplateOptions(),
    template: m.kind === 'template' ? m.template_key : null,
    setTemplate: (key: string) => m.kind === 'template' && set({ ...m, template_key: key }),
    fallback: m.kind === 'template' ? fallbackOf(m) : '',
    setFallback: (e: ChangeEvent<HTMLInputElement>) =>
      m.kind === 'template' &&
      set({
        ...m,
        params: e.target.value ? { '1': { kind: 'first_name', fallback: e.target.value } } : {},
      }),
    text: m.kind === 'template' ? null : m.text,
    setText: (e: ChangeEvent<HTMLInputElement>) =>
      m.kind !== 'template' && set({ ...m, text: value(e) }),
    buttons: m.kind === 'buttons' ? m.buttons.join('، ') : null,
    setButtons: (e: ChangeEvent<HTMLInputElement>) =>
      m.kind === 'buttons' && set({ ...m, buttons: splitButtons(value(e)) }),
  };
}
