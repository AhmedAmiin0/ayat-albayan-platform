import { z } from 'zod';
import type { RouteContract } from '@/route-map/route-map.types';

/** The parts of a JSON Schema node that say which keys an object takes. */
const nodeSchema = z.object({
  type: z.unknown().optional(),
  propertyNames: z.object({ enum: z.array(z.string()).optional() }).optional(),
  get properties() {
    return z.record(z.string(), nodeSchema).optional();
  },
  get additionalProperties() {
    return z.union([z.boolean(), nodeSchema]).optional();
  },
  /** `false` after a tuple's own positions. */
  get items() {
    return z.union([z.boolean(), nodeSchema]).optional();
  },
  get prefixItems() {
    return z.array(nodeSchema).default([]);
  },
  get anyOf() {
    return z.array(nodeSchema).default([]);
  },
  get oneOf() {
    return z.array(nodeSchema).default([]);
  },
});
type Node = z.infer<typeof nodeSchema>;

interface Shape {
  path: string;
  keys: string[];
  closed: boolean;
}

/** Route → place in the answer → keys. */
const placesSchema = z.record(z.string(), z.record(z.string(), z.array(z.string())));

export const installedAnswersSchema = z.object({
  /** The keys an installed copy of the schema takes at each place that refuses any other. */
  answers: placesSchema,
  /** The newer keys a route sends only on `with=`. */
  asked: placesSchema,
});
type InstalledAnswers = z.infer<typeof installedAnswersSchema>;

function shapesAt(node: Node, path: string): Shape[] {
  const fixed = node.propertyNames?.enum;
  const keys = fixed ?? Object.keys(node.properties ?? {});
  const closed = fixed !== undefined || node.additionalProperties === false;
  return keys.length > 0 ? [{ path, keys: keys.toSorted(), closed }] : [];
}

/** The shapes of a union, `null` left out; numbered when there are two or more. */
function variantsOf(node: Node): [string, Node][] {
  const shapes = [...node.anyOf, ...node.oneOf].filter((variant) => variant.type !== 'null');
  return shapes.map((variant, i) => [shapes.length > 1 ? `#${i + 1}` : '', variant]);
}

function childrenOf(node: Node): [string, Node][] {
  const properties = Object.entries(node.properties ?? {});
  const rest = { '[]': node.items, '{}': node.additionalProperties };
  return [
    ...properties.map(([key, child]): [string, Node] => [`.${key}`, child]),
    ...node.prefixItems.map((item, i): [string, Node] => [`[${i}]`, item]),
    ...Object.entries(rest).flatMap(([step, child]): [string, Node][] => {
      const { data } = nodeSchema.safeParse(child);
      return data ? [[step, data]] : [];
    }),
    ...variantsOf(node),
  ];
}

const shapesOf = (node: Node, path = ''): Shape[] => [
  ...shapesAt(node, path),
  ...childrenOf(node).flatMap(([step, child]) => shapesOf(child, path + step)),
];

/** An answer that is a word (`empty`, a file) has no shapes. */
function answerShapes(answer: unknown): Shape[] {
  const node = nodeSchema.safeParse(answer);
  return node.success ? shapesOf(node.data) : [];
}

/** The places of an answer that refuse an unknown key, with the keys they take. */
export const closedShapes = (answer: unknown): Record<string, string[]> =>
  Object.fromEntries(
    answerShapes(answer)
      .filter((shape) => shape.closed)
      .map((shape) => [shape.path, shape.keys]),
  );

const takesWith = (contract: RouteContract): boolean =>
  nodeSchema.safeParse(contract.query).data?.properties?.with !== undefined;

interface PlaceKeys {
  /** `METHOD path .place`. */
  at: string;
  frozen: string[];
  asked: string[];
  now: string[];
}

const changesAt = ({ at, frozen, asked, now }: PlaceKeys): string[] => [
  ...now.filter((key) => ![...frozen, ...asked].includes(key)).map((key) => `${at}.${key}`),
  ...frozen.filter((key) => !now.includes(key)).map((key) => `${at}.${key} is gone`),
];

/** Each key an installed app would refuse the whole answer over: one it knows not, or misses. */
export function changedKeys(
  { answers, asked }: InstalledAnswers,
  contracts: Record<string, RouteContract>,
): string[] {
  return Object.entries(answers).flatMap(([route, places]) => {
    const contract = contracts[route] ?? {};
    const shapes = answerShapes(contract.response);
    const listed = takesWith(contract) ? asked[route] : undefined;
    return Object.entries(places).flatMap(([path, frozen]) => {
      const now = shapes.find((shape) => shape.path === path)?.keys ?? [];
      return changesAt({ at: `${route} ${path}`, frozen, asked: listed?.[path] ?? [], now });
    });
  });
}
