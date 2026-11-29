import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mockCall } from '..';

const route = { method: 'GET', path: '/lists', response: z.array(z.string()) };

class Misfit extends Error {
  readonly body: { code: string; path: string };

  constructor(body: { code: string; path: string }) {
    super('misfit');
    this.body = body;
  }
}

function parse(schema: z.ZodType, body: unknown, path: string): unknown {
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  throw new Misfit({ code: 'bad_response', path });
}

describe('mockCall({ parse }) settles answers with the client parser it is given', () => {
  it("rejects a misfit with the parser's own error", async () => {
    const api = mockCall({ parse });
    api.onRead(() => ({ items: [] }));
    await expect(api.call({ route })).rejects.toMatchObject({
      body: { code: 'bad_response', path: '/lists' },
    });
  });

  it('hands a fitting answer through the parser', async () => {
    const api = mockCall({ parse });
    api.answer('GET', '/lists', ['a']);
    await expect(api.call({ route })).resolves.toEqual(['a']);
  });

  it('keeps an unanswered request undefined', async () => {
    await expect(mockCall({ parse }).call({ route })).resolves.toBeUndefined();
  });
});
