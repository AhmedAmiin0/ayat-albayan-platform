import type { TemplateParamsInput, TemplateView } from '@ab/shared';
import { paramFields, toParamsInput, type ParamValues } from './template-params';

type PreviewShape = Pick<TemplateView, 'key' | 'body_ar' | 'params' | 'buttons'>;

/**
 * The params the preview draws with: what would be sent, and each empty slot as its field name in
 * brackets, so the staff read which value is still missing instead of a raw {{n}}.
 */
export function previewParams(tpl: PreviewShape, values: ParamValues): TemplateParamsInput {
  const sent = toParamsInput(tpl, values);
  return paramFields(tpl).reduce<TemplateParamsInput>(
    (out, { slot, label }) => ({ ...out, [slot]: sent[slot] ?? `[${label}]` }),
    sent,
  );
}
