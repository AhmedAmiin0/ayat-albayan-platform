import { describe, expect, it } from 'vitest';
import { broadcastDetailSchema, broadcastPersonSchema } from '../../../../messaging';
import { aBroadcast, aBroadcastPerson } from '../index';

describe('the campaign builders', () => {
  it('build answers the contracts accept', () => {
    const draft = aBroadcast().build();
    expect(broadcastDetailSchema.parse(draft)).toEqual(draft);
    expect(draft).toMatchObject({ state: 'draft', people_total: null });
    const running = aBroadcast().running().build();
    expect(running).toMatchObject({ state: 'running', people_total: 3 });
    expect(aBroadcast().held('no_balance').build()).toMatchObject({
      state: 'held',
      held_reason: 'no_balance',
    });
    const person = aBroadcastPerson().sent().build();
    expect(broadcastPersonSchema.parse(person)).toEqual(person);
    expect(aBroadcastPerson().leftOut('stopped').nameHidden().build()).toMatchObject({
      outcome: 'left_out',
      reason: 'stopped',
      name: null,
    });
  });
});
