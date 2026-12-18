import type { z } from 'zod';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

interface TopicCodecOptions<M> {
  schema: z.ZodType<M>;
  /** The byte budget of one message by its kind. */
  limitOf: (msg: M) => number;
  /** The largest budget: anything bigger is dropped before parsing. */
  max: number;
}

export interface TopicCodec<M> {
  encode: (msg: M) => Uint8Array | null;
  decode: (bytes: Uint8Array) => M | null;
}

// Typed `unknown` rather than `any`: the value goes straight into the zod contract.
const decodeJson: (text: string) => unknown = JSON.parse;

function parse(text: string): unknown {
  try {
    return decodeJson(text);
  } catch {
    return null;
  }
}

/**
 * A data topic's codec: JSON over the zod contract, nothing over its budget sent or kept, and
 * malformed or oversized bytes become null (never a throw).
 */
export function topicCodec<M>({ schema, limitOf, max }: TopicCodecOptions<M>): TopicCodec<M> {
  const fits = (msg: M, bytes: Uint8Array): boolean => bytes.length <= limitOf(msg);
  return {
    encode: (msg) => {
      const bytes = encoder.encode(JSON.stringify(msg));
      return fits(msg, bytes) ? bytes : null;
    },
    decode: (bytes) => {
      if (bytes.length > max) return null;
      const parsed = schema.safeParse(parse(decoder.decode(bytes)));
      return parsed.success && fits(parsed.data, bytes) ? parsed.data : null;
    },
  };
}
