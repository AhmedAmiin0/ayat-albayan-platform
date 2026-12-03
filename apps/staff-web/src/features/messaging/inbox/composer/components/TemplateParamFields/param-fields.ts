import { renderTemplateBody, templateBlock, type TemplateView } from '@ab/shared';
import { t } from '@ab/web-kit';
import {
  freeTextField,
  paramFields,
  toParamsInput,
  urlButton,
  type ParamValues,
} from '@/features/messaging/inbox/composer/lib/template-params';

const c = t.inbox.composer;

export const requiredText = (label: string): string => c.required.replace('{field}', label);

/** A lesson time is never typed: its error asks for the lesson. */
export const slotError = (label: string, fromLesson: boolean): string =>
  fromLesson ? c.pickLesson : requiredText(label);

/** The error of a flagged slot, else none. */
export function flagged(
  missing: readonly string[],
  slot: string,
  text: string,
): string | undefined {
  return missing.includes(slot) ? text : undefined;
}

/** The link the button opens, with the typed suffix or the placeholder while empty. */
export function buttonLink(url: string, suffix: string | undefined): string {
  return url.replace('{{1}}', suffix?.trim() || '{{1}}');
}

/**
 * The fields' inputs: the meeting-link suffix, the staff's own free-text slot, and the message
 * as the family will see it in WhatsApp (header, body, grey footer, the buttons under it).
 */
export function paramView(tpl: TemplateView, values: ParamValues) {
  const params = toParamsInput(tpl, values);
  const free = freeTextField(tpl);
  return {
    url: urlButton(tpl),
    free,
    fields: paramFields(tpl).filter(({ slot }) => slot !== free),
    preview: renderTemplateBody(tpl.body_ar, params),
    block: templateBlock(tpl, params),
  };
}
