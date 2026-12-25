import { deflate, inflate } from './deflate';
import { readEnvelope, writeEnvelope } from './envelope';
import { framesOf, readFrame } from './frame';
import { createInbox } from './inbox';
import { inTurn } from './in-turn';
import { createPacedQueue } from './paced-queue';
import type { Wire, WireClock, WireLetter, WireMessage, WireOptions } from './wire.types';

/** A shorter payload gains nothing from deflating. */
const DEFLATE_OVER = 256;

const browserClock: WireClock = {
  now: () => performance.now(),
  later: (run, ms) => {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  },
};

async function pack(letter: WireLetter): Promise<WireMessage> {
  const { payload } = letter;
  const small = payload.length > DEFLATE_OVER ? await deflate(payload) : null;
  const smaller = small !== null && small.length < payload.length ? small : null;
  return {
    deflated: smaller !== null,
    body: writeEnvelope({ ...letter, payload: smaller ?? payload }),
  };
}

async function unpack({ deflated, body }: WireMessage): Promise<WireLetter | null> {
  const letter = readEnvelope(body);
  if (!letter || !deflated) return letter;
  const payload = await inflate(letter.payload);
  return payload && { ...letter, payload };
}

/** One number for all that is sent before the page gets to do anything else. */
function batches({ later }: WireClock): () => number {
  let batch = 0;
  let open = false;
  const close = () => {
    open = false;
  };
  return () => {
    if (!open) {
      batch += 1;
      later(close, 0);
    }
    open = true;
    return batch;
  };
}

const alone = (): number => 1;

/** Messages over Agora's data stream (docs/82 §4): 1 KB packets, sent to all, at a set pace. */
export function createWire(options: WireOptions): Wire {
  const { identity, send, deliver, writers = alone, clock = browserClock } = options;
  const queue = createPacedQueue({ send, clock, writers });
  const batchNow = batches(clock);
  const inbox = createInbox(clock.now);
  // Deflating and inflating end when they end: each sender's messages still go in order.
  const outgoing = inTurn();
  const incoming = new Map<number, ReturnType<typeof inTurn>>();
  let lastId = 0;

  const open = async (uid: number, message: WireMessage): Promise<void> => {
    const letter = await unpack(message);
    if (!letter) return;
    if (letter.to.length === 0 || letter.to.includes(identity)) await deliver(uid, letter);
  };
  const turnOf = (uid: number) => {
    const turn = incoming.get(uid) ?? inTurn();
    incoming.set(uid, turn);
    return turn;
  };

  return {
    async send(payload, { topic, to = [] }) {
      const batch = batchNow();
      const queued = await outgoing(async () => {
        const message = await pack({ topic, to, payload });
        lastId += 1;
        const packets = framesOf({ id: lastId, ...message });
        return { done: queue.push({ topic, to, batch, packets }) };
      });
      await queued.done;
    },
    async receive(uid, packet) {
      const frame = readFrame(packet);
      const message = frame && inbox.take(uid, frame);
      if (message) await turnOf(uid)(() => open(uid, message)).catch(() => undefined);
    },
    forget: (uid) => {
      inbox.forget(uid);
      incoming.delete(uid);
    },
    stop: queue.stop,
  };
}
