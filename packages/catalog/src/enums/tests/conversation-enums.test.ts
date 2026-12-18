import { describe, expect, it } from 'vitest';
import {
  CONVERSATION_CHANNELS,
  CONVERSATION_STATUSES,
  conversationChannelSchema,
  conversationStatusSchema,
} from '..';

describe('conversation enums (docs/77 §4, migration 20261222000100)', () => {
  it('list the three channels and the four statuses in the DB order', () => {
    expect(CONVERSATION_CHANNELS).toEqual(['whatsapp', 'instagram', 'messenger']);
    expect(CONVERSATION_STATUSES).toEqual(['open', 'pending', 'snoozed', 'closed']);
  });

  it('accept each member and nothing else', () => {
    expect(conversationChannelSchema.options).toEqual([...CONVERSATION_CHANNELS]);
    expect(conversationStatusSchema.options).toEqual([...CONVERSATION_STATUSES]);
    expect(conversationChannelSchema.validate('telegram')).toBe(false);
    expect(conversationStatusSchema.validate('waiting')).toBe(false);
  });
});
