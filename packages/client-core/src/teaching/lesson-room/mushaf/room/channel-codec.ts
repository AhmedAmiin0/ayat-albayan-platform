import type { z } from 'zod';
import type { ChannelCodec } from './mushaf-room.port';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

interface CodecSpec<M extends { t: string }> {
  topic: string;
  schema: z.ZodType<M>;
  /** A live message's budget in bytes. */
  max: number;
  /** A `sync` chunk's budget, the only message allowed past `max` unless `large` names more. */
  syncMax: number;
  /** Types that may use `syncMax` too (the video's `open` carries a link); `sync` by default. */
  large?: readonly M['t'][];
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
 * A topic's codec: nothing over its budget is ever sent, and bytes from the channel become a
 * message only when they pass the zod contract and fit the budget of their type.
 */
export function channelCodec<M extends { t: string }>(spec: CodecSpec<M>): ChannelCodec<M> {
  const large: ReadonlySet<string> = new Set(spec.large ?? ['sync']);
  const limitOf = (msg: M): number => (large.has(msg.t) ? spec.syncMax : spec.max);
  const fits = (msg: M, bytes: Uint8Array): boolean => bytes.length <= limitOf(msg);
  return {
    topic: spec.topic,
    encode: (msg) => {
      const bytes = encoder.encode(JSON.stringify(msg));
      return fits(msg, bytes) ? bytes : null;
    },
    decode: (bytes) => {
      if (bytes.length > spec.syncMax) return null;
      const parsed = spec.schema.safeParse(parse(decoder.decode(bytes)));
      return parsed.success && fits(parsed.data, bytes) ? parsed.data : null;
    },
  };
}
