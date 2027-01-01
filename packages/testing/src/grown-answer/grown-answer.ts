import { z } from 'zod';

const objectSchema = z.record(z.string(), z.unknown());

/**
 * The same answer from a later server: every object in it has one more key, `later`. A map whose
 * keys are a closed list (`closed`, by its name) stays as it is.
 */
export function grownAnswer(answer: unknown, closed: readonly string[] = []): unknown {
  if (Array.isArray(answer)) return answer.map((item) => grownAnswer(item, closed));
  const object = objectSchema.safeParse(answer);
  if (!object.success) return answer;
  const entries = Object.entries(object.data).map(([key, value]) => [
    key,
    closed.includes(key) ? value : grownAnswer(value, closed),
  ]);
  return { ...Object.fromEntries(entries), later: 1 };
}
