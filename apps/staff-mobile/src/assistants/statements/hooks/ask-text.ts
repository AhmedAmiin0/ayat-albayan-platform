import type { AssistantStatementView } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { statementMonth } from '@/sales-money';
import type { StatementMove } from './use-statement-ask.types';

const S = t.assistants.statements;

type Ask = (s: AssistantStatementView) => { message: string; label: string };

/** The question each move asks first and its confirm verb, as the web. */
const ASK: Record<StatementMove, Ask> = {
  approve: (s) => ({
    message: t.mobileSalesMoney.approveAsk
      .replace('{assistant}', s.assistant.name)
      .replace('{month}', statementMonth(s)),
    label: t.payouts.approve,
  }),
  reopen: (s) => ({
    message: `${S.reopenTitle.replace('{assistant}', s.assistant.name)}. ${S.reopenBody}`,
    label: t.finance.reopen,
  }),
  unpay: (s) => ({
    message: `${S.unpayTitle.replace('{assistant}', s.assistant.name)}. ${S.unpayBody}`,
    label: t.finance.unpay,
  }),
};

export const askText = (move: StatementMove, s: AssistantStatementView) => ASK[move](s);
