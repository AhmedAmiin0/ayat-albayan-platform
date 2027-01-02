import { ALL_PUSH_KINDS } from '@ab/catalog';
import { expect, it } from 'vitest';
import { webUrgency } from './web-push.urgency';

it('a chat message is urgent in a browser too; every other kind is as before', () => {
  expect(ALL_PUSH_KINDS.filter((kind) => webUrgency(kind) === 'high')).toEqual(['channel_message']);
  expect(webUrgency('payment_due')).toBe('normal');
});
