import type { AnswerTurn } from '@/modules/messaging/numbers/crm/ai/answer';

/** What the texts are searched for: the client's words since the academy last wrote. */
export function questionOf(turns: readonly AnswerTurn[]): string {
  const lastAcademy = turns.findLastIndex((t) => t.from === 'academy');
  return turns
    .slice(lastAcademy + 1)
    .map((t) => t.text)
    .join(' ');
}
