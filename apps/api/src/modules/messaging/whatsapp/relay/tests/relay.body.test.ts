import { describe, expect, it } from 'vitest';
import { TO } from '@/modules/messaging/whatsapp/relay/relay.fakes';
import { relayBodySchema } from '@/modules/messaging/whatsapp/relay/relay.schema';

describe('relayBodySchema', () => {
  it('parses a valid send into its request', () => {
    const result = relayBodySchema.parse({ to: TO, type: 'text', text: 'x' });
    expect(result.success && result.data.type).toBe('text');
  });

  it('never throws on a bad body: the failure is left for the 422 after the bearer check', () => {
    for (const body of [undefined, null, 'x', [], { type: 'text' }]) {
      expect(relayBodySchema.parse(body).success).toBe(false);
    }
  });
});
