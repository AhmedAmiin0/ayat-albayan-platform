import { describe, expect, it } from 'vitest';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { togglePicked } from './toggle-picked';

const a = thread({ phone_e164: '+966500000001', display_name: 'A' });
const b = thread({ phone_e164: '+966500000002', display_name: null });

describe('togglePicked', () => {
  it('adds a chat with its name while there is room', () => {
    expect([...togglePicked(new Map(), a, false)]).toEqual([['+966500000001', 'A']]);
  });

  it('removes a picked chat, even when the pick is full', () => {
    const picked = new Map([[a.phone_e164, 'A']]);
    expect(togglePicked(picked, a, true).size).toBe(0);
  });

  it('adds nothing once the pick is full', () => {
    const picked = new Map([[a.phone_e164, 'A']]);
    expect([...togglePicked(picked, b, true).keys()]).toEqual([a.phone_e164]);
  });

  it('leaves the given map untouched', () => {
    const picked = new Map([[a.phone_e164, 'A']]);
    togglePicked(picked, b, false);
    expect(picked.size).toBe(1);
  });
});
