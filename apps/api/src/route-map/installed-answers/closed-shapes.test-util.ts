import { z } from 'zod';
import type { Shape } from './installed-answers.types';

/** The parts of a JSON Schema node that say which keys an object takes, and which it needs. */
export const nodeSchema = z.object({
  type: z.union([z.string(), z.array(z.string())]).optional(),
  required: z.array(z.string()).default([]),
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

/** A value without a type (`unknown`, a custom check) may be null too. */
function takesNull({ type, anyOf, oneOf }: Node): boolean {
  const shapes = [...anyOf, ...oneOf];
  return shapes.length > 0 ? shapes.some(takesNull) : [type ?? 'null'].flat().includes('null');
}

/** The value under a key: an object's own, or the one that all keys of a map share. */
const valueAt = ({ properties, additionalProperties }: Node, key: string): Node =>
  properties?.[key] ?? nodeSchema.safeParse(additionalProperties).data ?? nodeSchema.parse({});

function shapesAt(node: Node, path: string): Shape[] {
  const fixed = node.propertyNames?.enum;
  const keys = (fixed ?? Object.keys(node.properties ?? {})).toSorted();
  const closed = fixed !== undefined || node.additionalProperties === false;
  const optional = keys.filter((key) => !node.required.includes(key));
  const nullable = keys.filter((key) => takesNull(valueAt(node, key)));
  return keys.length > 0 ? [{ path, keys, optional, nullable, closed }] : [];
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
export function answerShapes(answer: unknown): Shape[] {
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
