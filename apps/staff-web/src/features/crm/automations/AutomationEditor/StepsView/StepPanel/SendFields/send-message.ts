import type { AutomationMessage } from '@ab/shared';

type Template = Extract<AutomationMessage, { kind: 'template' }>;

/** Buttons typed as one line, split on Arabic or Latin commas; at most three. */
export const splitButtons = (line: string): string[] =>
  line
    .split(/[,،]/u)
    .map((b) => b.trim())
    .filter((b) => b !== '')
    .slice(0, 3);

export const fallbackOf = (m: Template): string => {
  const first = m.params['1'];
  return first?.kind === 'first_name' ? first.fallback : '';
};

const textOf = (m: AutomationMessage): string => (m.kind === 'template' ? '' : m.text);

/** The message as another kind, keeping the text it had. */
export function messageOfKind(kind: string, m: AutomationMessage): AutomationMessage {
  if (kind === 'text') return { kind: 'text', text: textOf(m) };
  if (kind === 'buttons') return { kind: 'buttons', text: textOf(m), buttons: [] };
  return { kind: 'template', template_key: '', params: {} };
}
