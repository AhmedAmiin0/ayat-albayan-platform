import { describe, expect, it } from 'vitest';
import { routeOf } from '@/modules/messaging/whatsapp/numbers/number-route';
import {
  C1,
  N2,
  overlayNum,
  routePass,
  THREE,
} from '@/modules/messaging/whatsapp/numbers/number-route.fakes';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';

// A campaign row leaves only from the number it was stamped with: that number's day cap, room
// and «one running campaign per number» are counted on it (docs/77-crm-campaigns-plan rule 7).

const C2 = '00000000-0000-4000-8000-0000000000c2';
const NUMBERS = [
  ...THREE,
  overlayNum({ id: C2, phone_number_id: '1000000004', purpose: 'chat', is_default: false }),
];
const template = templateRow({ key: 'offer', line: 'chat' });
const row = (over: Parameters<typeof dueMessage>[0] = {}) =>
  dueMessage({
    template_key: 'offer',
    line: 'chat',
    number_id: C2,
    origin_kind: 'broadcast',
    ...over,
  });
const approvedOn = (ids: string[]) => ({
  offer: Object.fromEntries(ids.map((id) => [id, 'approved'])),
});

describe('routeOf: a campaign row', () => {
  it('leaves from its stamped number, not the template default', () => {
    const pass = routePass({
      numbers: NUMBERS,
      approvals: approvedOn([C1, C2]),
      rules: { offer: C1 },
    });
    expect(routeOf(pass, { row: row(), template })).toEqual({ numberId: C2, line: 'chat' });
  });

  it('its number is off: none (it waits), never another number', () => {
    const off = [
      ...THREE,
      overlayNum({ id: C2, purpose: 'chat', is_default: false, enabled: false }),
    ];
    const pass = routePass({ numbers: off, approvals: approvedOn([C1, C2]) });
    expect(routeOf(pass, { row: row(), template })).toBeNull();
  });

  it('the template is not approved on its number: none', () => {
    const pass = routePass({ numbers: NUMBERS, approvals: approvedOn([C1]) });
    expect(routeOf(pass, { row: row(), template })).toBeNull();
  });

  it('stamped with a notifications number: none, a campaign leaves only from a chat number', () => {
    const pass = routePass({ numbers: NUMBERS, approvals: approvedOn([N2]) });
    expect(routeOf(pass, { row: row({ number_id: N2 }), template })).toBeNull();
  });

  it('any other template row routes as before', () => {
    const pass = routePass({
      numbers: NUMBERS,
      approvals: approvedOn([C1, C2]),
      rules: { offer: C1 },
    });
    expect(routeOf(pass, { row: row({ origin_kind: null }), template })?.numberId).toBe(C1);
  });
});
