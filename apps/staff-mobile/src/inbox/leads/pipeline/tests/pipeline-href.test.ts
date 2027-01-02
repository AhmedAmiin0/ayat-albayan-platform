import { aPipelineCard } from '@ab/shared/testing';
import type { PipelineMove } from '@ab/shared';
import { actionHref } from '@/inbox/leads/pipeline/pipeline-href';

// docs/77-crm-pipeline-plan «Where the actions go»: no family → the booking screen of this tree,
// always with the lead, its number and a name; a family → its chat; never a wizard for a family.

const move = (opens: PipelineMove['opens'], reason: PipelineMove['reason']): PipelineMove => ({
  stage: reason === 'subscribe' ? 'converted' : 'trial_booked',
  kind: 'action',
  reason,
  at: null,
  opens,
});
const card = aPipelineCard().withPhone('+966500000501').named('أم سارة').build();

const params = { leadId: card.lead_id, phone: '+966500000501', name: 'أم سارة' };

test.each([
  { base: '', opens: 'wizard', reason: 'book_trial', path: '/inbox/book', mode: {} },
  {
    base: '',
    opens: 'wizard',
    reason: 'subscribe',
    path: '/inbox/book',
    mode: { mode: 'subscribe' },
  },
  {
    base: '/sales',
    opens: 'register',
    reason: 'book_trial',
    path: '/sales/inbox/book',
    mode: { mode: 'register' },
  },
] as const)('tree $base, $opens, $reason', ({ base, opens, reason, path, mode }) => {
  expect(actionHref({ base, card, move: move(opens, reason) })).toEqual({
    pathname: path,
    params: { ...params, ...mode },
  });
});

test.each(['', '/sales'] as const)(
  'a family opens its chat in tree %j, for both actions',
  (base) => {
    for (const reason of ['book_trial', 'subscribe'] as const)
      expect(actionHref({ base, card, move: move('chat', reason) })).toBe(
        `${base}/inbox/thread/%2B966500000501`,
      );
  },
);

test('a card with no name still sends a name: its number', () => {
  const nameless = aPipelineCard().withPhone('+966500000501').named(null).build();
  const href = actionHref({ base: '', card: nameless, move: move('wizard', 'book_trial') });
  expect(href).toMatchObject({ params: { name: expect.stringMatching(/^\+966/) } });
});

test('nothing opens without a number', () => {
  const hidden = aPipelineCard().withPhone(null).build();
  expect(actionHref({ base: '', card: hidden, move: move('chat', 'subscribe') })).toBeNull();
});
