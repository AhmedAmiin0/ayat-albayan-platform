import type { PipelineMove } from '@ab/shared';
import { aPipelineCard } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { actionTarget } from '@/features/sales/pipeline/api';

// docs/77-crm-pipeline-plan «Where the actions go»: by the tree first, then by what opens; a card
// with a family opens the chat (the server names it), never a new-student wizard.

const move = (reason: 'book_trial' | 'subscribe', opens: PipelineMove['opens']): PipelineMove => ({
  stage: reason === 'book_trial' ? 'trial_booked' : 'converted',
  kind: 'action',
  reason,
  at: null,
  opens,
});
const card = aPipelineCard().named('أم سارة').withPhone('+966598917071').build();

describe('actionTarget', () => {
  it('admin tree, no family: the wizard with the lead, plus pkg=8 for a subscription', () => {
    expect(actionTarget({ move: move('book_trial', 'wizard'), card, base: 'admin' })).toEqual({
      kind: 'wizard',
      to: '/admin/book',
      search: { leadId: card.lead_id, phone: card.phone, name: 'أم سارة', pkg: undefined },
    });
    const sub = actionTarget({ move: move('subscribe', 'wizard'), card, base: 'admin' });
    expect(sub).toMatchObject({ kind: 'wizard', search: { pkg: '8' } });
  });

  it('sales tree, no family: the register dialog for a trial, the chat for a subscription', () => {
    expect(actionTarget({ move: move('book_trial', 'register'), card, base: 'sales' })).toEqual({
      kind: 'register',
    });
    expect(actionTarget({ move: move('subscribe', 'chat'), card, base: 'sales' })).toEqual({
      kind: 'chat',
      link: { to: '/sales/inbox', search: { phone: card.phone, page: 1 } },
    });
  });

  it('a custom sales role the server would send to the wizard stays in the sales tree', () => {
    expect(actionTarget({ move: move('book_trial', 'wizard'), card, base: 'sales' })?.kind).toBe(
      'register',
    );
    expect(actionTarget({ move: move('subscribe', 'wizard'), card, base: 'sales' })?.kind).toBe(
      'chat',
    );
  });

  it.each(['admin', 'sales'] as const)('a family opens the chat in the %s tree', (base) => {
    const family = aPipelineCard().ofFamily('family').build();
    for (const reason of ['book_trial', 'subscribe'] as const)
      expect(actionTarget({ move: move(reason, 'chat'), card: family, base })).toMatchObject({
        kind: 'chat',
        link: { to: `/${base}/inbox` },
      });
  });

  it('opens nothing without a number or for a move that opens nothing', () => {
    const hidden = aPipelineCard().withPhone(null).build();
    expect(
      actionTarget({ move: move('subscribe', 'chat'), card: hidden, base: 'admin' }),
    ).toBeNull();
    expect(actionTarget({ move: move('subscribe', null), card, base: 'admin' })).toBeNull();
  });
});
