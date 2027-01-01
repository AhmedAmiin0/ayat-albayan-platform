import { z } from 'zod';
import type { RouteContract } from '@/route-map/route-map.types';
import { answerShapes, nodeSchema } from './closed-shapes.test-util';
import type { Keys } from './installed-answers.types';

/** Route → place in the answer → keys. */
const placesSchema = z.record(z.string(), z.record(z.string(), z.array(z.string())));

export const installedAnswersSchema = z.object({
  /** The keys an installed copy of the schema takes at each place that refuses any other. */
  answers: placesSchema,
  /** Those of them the copy can do without: it refuses the answer when any other is missing. */
  optional: placesSchema,
  /** Those of them the copy reads as null: it refuses the answer when any other is null. */
  nullable: placesSchema,
  /** The newer keys a route sends only on `with=`. */
  asked: placesSchema,
});
type InstalledAnswers = z.infer<typeof installedAnswersSchema>;

const takesWith = (contract: RouteContract): boolean =>
  nodeSchema.safeParse(contract.query).data?.properties?.with !== undefined;

interface PlaceKeys {
  /** `METHOD path .place`. */
  at: string;
  frozen: Keys;
  asked: string[];
  now: Keys;
}

function changesAt({ at, frozen, asked, now }: PlaceKeys): string[] {
  const loosened = (kind: 'optional' | 'nullable') =>
    frozen.keys.filter((key) => now[kind].includes(key) && !frozen[kind].includes(key));
  const changes = {
    '': now.keys.filter((key) => ![...frozen.keys, ...asked].includes(key)),
    ' is gone': frozen.keys.filter((key) => !now.keys.includes(key)),
    ' may be missing': loosened('optional'),
    ' may be null': loosened('nullable'),
  };
  return Object.entries(changes).flatMap(([what, keys]) =>
    keys.map((key) => `${at}.${key}${what}`),
  );
}

const NO_KEYS: Keys = { keys: [], optional: [], nullable: [] };

/**
 * Each key an installed app would refuse the whole answer over: one it knows not or misses, or one
 * that may be missing or null where its copy needs a value.
 */
export function changedKeys(
  { answers, optional, nullable, asked }: InstalledAnswers,
  contracts: Record<string, RouteContract>,
): string[] {
  return Object.entries(answers).flatMap(([route, places]) => {
    const contract = contracts[route] ?? {};
    const shapes = answerShapes(contract.response);
    const listed = takesWith(contract) ? asked[route] : undefined;
    return Object.entries(places).flatMap(([path, keys]) => {
      const now = shapes.find((shape) => shape.path === path) ?? NO_KEYS;
      const here = (facts: InstalledAnswers['answers']) => facts[route]?.[path] ?? [];
      const frozen = { keys, optional: here(optional), nullable: here(nullable) };
      return changesAt({ at: `${route} ${path}`, frozen, asked: listed?.[path] ?? [], now });
    });
  });
}
