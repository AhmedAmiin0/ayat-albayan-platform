import { createHash } from 'node:crypto';
import { z } from 'zod';

const jsonObject = z.record(z.string(), z.unknown());

/** Keys sorted at every level: the same content always hashes the same. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  const object = jsonObject.safeParse(value);
  if (!object.success) return value;
  const { data } = object;
  return Object.fromEntries(
    Object.keys(data)
      .sort()
      .map((k) => [k, canonical(data[k])]),
  );
}

/** sha256 of what the platform would write: equal to the stored hash ⇒ nothing to send (rule 8). */
export const contentHash = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
