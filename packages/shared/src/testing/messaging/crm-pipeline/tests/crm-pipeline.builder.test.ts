import { describe, expect, it } from 'vitest';
import { pipelineCardSchema } from '../../../../messaging';
import { aPipelineCard } from '..';

describe('aPipelineCard', () => {
  it('builds a card the contract accepts', () => {
    expect(pipelineCardSchema.safeParse(aPipelineCard().build()).success).toBe(true);
  });

  it('changes only what it is told', () => {
    const card = aPipelineCard()
      .inStage('trial_booked')
      .ofFamily('family', true)
      .locked('no_owner')
      .withTrial({ state: 'ahead', starts_at: '2027-01-02T10:00:00.000Z', ends_at: null })
      .build();
    expect(card).toMatchObject({
      stage: 'trial_booked',
      family: 'family',
      subscribed: true,
      locked: 'no_owner',
      trial: { state: 'ahead' },
    });
    expect(pipelineCardSchema.safeParse(card).success).toBe(true);
  });
});
