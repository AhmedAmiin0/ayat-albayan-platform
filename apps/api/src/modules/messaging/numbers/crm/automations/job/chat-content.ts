import type { AutomationMessage } from '@ab/shared';
import type { ChatContent } from '@/modules/messaging/whatsapp';

/** Seven digits of any script make a «name» a phone number, never a name. */
const PHONE_LIKE = /(?:\p{Nd}\D*){7}/u;

/** The first word of a contact's name; null when there is none or it is a number. */
export function firstNameOf(name: string | null): string | null {
  const first = name?.trim().split(/\s+/u)[0] ?? '';
  if (first === '' || PHONE_LIKE.test(name ?? '')) return null;
  return first;
}

type Template = Extract<AutomationMessage, { kind: 'template' }>;

const paramsOf = (message: Template, name: string | null): Record<string, string> =>
  Object.fromEntries(
    Object.entries(message.params).map(([n, p]) => [
      n,
      p.kind === 'text' ? p.value : (firstNameOf(name) ?? p.fallback),
    ]),
  );

/** What queueChatMessage sends for a step's message, values fixed for this person. */
export function chatContentOf(message: AutomationMessage, name: string | null): ChatContent {
  if (message.kind === 'template')
    return { kind: 'template', key: message.template_key, params: paramsOf(message, name) };
  if (message.kind === 'text') return { kind: 'text', body: message.text };
  return { kind: 'buttons', body: message.text, buttons: message.buttons };
}
