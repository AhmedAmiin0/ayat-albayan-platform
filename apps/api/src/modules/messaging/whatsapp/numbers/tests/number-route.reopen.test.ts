import { describe, expect, it } from 'vitest';
import { routeOf } from '@/modules/messaging/whatsapp/numbers/number-route';
import {
  C1,
  N1,
  N2,
  overlayNum,
  routePass,
  THREE,
} from '@/modules/messaging/whatsapp/numbers/number-route.fakes';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';

// Module mode: a closed chat's reopen moved to the notifications number leaves from its stamp.

const template = templateRow({ key: 'welcome_greeting', line: 'chat' });
const reopen = (over: Parameters<typeof dueMessage>[0] = {}) =>
  dueMessage({
    template_key: 'welcome_greeting',
    dedup_key: 'reopen:+966500000001:2026-12-22',
    line: 'notifications',
    number_id: N2,
    ...over,
  });

describe('routeOf: a reopen stamped with a notifications number', () => {
  it('leaves from that number', () => {
    expect(routeOf(routePass(), { row: reopen(), template })).toEqual({
      numberId: N2,
      line: 'notifications',
    });
  });

  it('no number stamped: the notifications default', () => {
    expect(routeOf(routePass(), { row: reopen({ number_id: null }), template })?.numberId).toBe(N1);
  });

  it('that number cannot send now: none (it waits, never another number)', () => {
    const off = [THREE[0], overlayNum({ id: N2, is_default: false, enabled: false }), THREE[2]];
    expect(routeOf(routePass({ numbers: off }), { row: reopen(), template })).toBeNull();
  });

  it('a reopen stamped chat routes as a template, as before', () => {
    const row = reopen({ line: 'chat', number_id: null });
    const pass = routePass({ approvals: { welcome_greeting: { [C1]: 'approved' } } });
    expect(routeOf(pass, { row, template })).toEqual({ numberId: C1, line: 'chat' });
  });
});
