import { describe, expect, it } from 'vitest';
import { pupil } from '@/features/messaging/inbox/testing/inbox-fixture';
import { subscribeLabel } from '@/features/messaging/inbox/sales/subscription';
import {
  pickOf,
  subscribeAria,
} from '@/features/messaging/inbox/sales/SubscribePanel/subscribe-panel';

const student = pupil({ name: 'Joud' });

describe('subscribe panel helpers', () => {
  it('picks only the label fields of the student', () => {
    expect(pickOf(student)).toEqual({ id: student.id, name: 'Joud', code: student.code });
  });

  it('names the child after the button text', () => {
    expect(subscribeAria(student)).toBe(`${subscribeLabel(student.subscription)} — Joud`);
  });
});
