import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { domainEvent, EVENT_KINDS } from '../events.schemas';

// Rows wait in the outbox across a release, so a kind or a payload must not change unseen.
describe('the domain events (R-GND-01)', () => {
  it('keep their kinds in order and the JSON schema of each payload', async () => {
    const kept = { kinds: EVENT_KINDS, schema: z.toJSONSchema(domainEvent) };
    await expect(`${JSON.stringify(kept, null, 1)}\n`).toMatchFileSnapshot(
      './__snapshots__/events.json',
    );
  });
});
