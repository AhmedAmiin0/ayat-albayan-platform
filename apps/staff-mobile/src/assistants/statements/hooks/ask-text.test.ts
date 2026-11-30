import { t } from '@ab/mobile-kit';
import { statement } from '@/assistants/api/fixtures';
import { statementMonth } from '@/sales-money';
import { askText } from './ask-text';

const S = t.assistants.statements;

test('approve names the salesperson and the month; its verb is approve', () => {
  const s = statement({ status: 'draft' });
  const ask = askText('approve', s);
  expect(ask.message).toContain(s.assistant.name);
  expect(ask.message).toContain(statementMonth(s));
  expect(ask.label).toBe(t.payouts.approve);
});

test('reopen and un-pay ask with their title and body', () => {
  const s = statement({ status: 'paid' });
  expect(askText('reopen', s)).toEqual({
    message: `${S.reopenTitle.replace('{assistant}', s.assistant.name)}. ${S.reopenBody}`,
    label: t.finance.reopen,
  });
  expect(askText('unpay', s)).toEqual({
    message: `${S.unpayTitle.replace('{assistant}', s.assistant.name)}. ${S.unpayBody}`,
    label: t.finance.unpay,
  });
});
