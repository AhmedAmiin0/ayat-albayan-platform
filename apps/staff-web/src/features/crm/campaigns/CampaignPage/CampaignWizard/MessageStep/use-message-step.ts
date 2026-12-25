import { crmBroadcastTemplatesQuery } from '@ab/client-core';
import type { BroadcastParams } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { campaignCalls } from '@/features/crm/campaigns/api';
import type { StepProps } from '@/features/crm/campaigns/CampaignPage/CampaignWizard/CampaignWizard.types';

const DIGIT = /\p{Nd}/u;
type Value = BroadcastParams[string];

/** The slot's text: a fixed text keeps its source, anything else is the name's fallback. */
const typed = (now: Value | undefined, text: string): Value =>
  now?.source === 'text'
    ? { source: 'text', value: text }
    : { source: 'first_name', fallback: text };

const shown = (value: Value): string => (value.source === 'text' ? value.value : value.fallback);

/** The template, one value per {{n}} and the pace; a fixed text may hold no digit (rule 2). */
export function useMessageStep({ draft, onChange }: StepProps) {
  const templates = useQuery(crmBroadcastTemplatesQuery(campaignCalls));
  const items = templates.data?.items ?? [];
  const template = items.find((x) => x.key === draft.template_key) ?? null;
  const slots = template ? template.params.map((_, i) => String(i + 1)) : [];
  const setValue = (slot: string, value: Value) =>
    onChange({ params: { ...draft.params, [slot]: value } });
  return {
    templates,
    noTemplates: (d: { items: unknown[] }) => d.items.length === 0,
    options: items.map((x) => ({ value: x.key, label: x.name })),
    template,
    templateKey: draft.template_key ?? '',
    pickTemplate: (key: string) => onChange({ template_key: key || null, params: {} }),
    slots: slots.map((slot) => ({
      slot,
      label: t.crm.campaigns.message.param.replace('{n}', slot),
      value: draft.params[slot] ?? { source: 'first_name', fallback: '' },
      text: shown(draft.params[slot] ?? { source: 'first_name', fallback: '' }),
    })),
    pickSource: (slot: string, source: Value['source']) =>
      setValue(slot, source === 'text' ? { source, value: '' } : { source, fallback: '' }),
    typeValue: (slot: string, text: string) => setValue(slot, typed(draft.params[slot], text)),
    digitIn: (value: Value) => value.source === 'text' && DIGIT.test(value.value),
    sources: [
      { value: 'first_name' as const, label: t.crm.campaigns.message.firstName },
      { value: 'text' as const, label: t.crm.campaigns.message.text },
    ],
    pace: { per_minute: draft.per_minute, day_cap: draft.day_cap },
    setPace: (key: 'per_minute' | 'day_cap', raw: string) => onChange({ [key]: Number(raw) }),
  };
}
