import { describe, expect, it } from 'vitest';
import { relayHeadersSchema } from '@/modules/messaging/whatsapp/relay/relay.schema';

describe('relayHeadersSchema', () => {
  it('keeps the Bearer header and drops the others', () => {
    const headers = { authorization: 'Bearer k', host: 'api' };
    expect(relayHeadersSchema.parse(headers)).toEqual({ authorization: 'Bearer k' });
  });

  it('reads a missing or unreadable header as absent, never a 400', () => {
    expect(relayHeadersSchema.parse({})).toEqual({ authorization: undefined });
    expect(relayHeadersSchema.parse({ authorization: ['a', 'b'] })).toEqual({
      authorization: undefined,
    });
  });
});
