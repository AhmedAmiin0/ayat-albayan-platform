/** A whole sync fits many times over; anything older is dropped. */
const HELD_MAX = 256;

export type TopicListener<M, S> = (msg: M, from: S) => void;

interface Heard<M, S> {
  msg: M;
  from: S;
}

interface Listens<P> {
  listen(listener: (packet: P) => void): () => void;
}

/**
 * Listens from the moment the port exists and holds what arrives until the first subscriber: a
 * leader pushes its state as soon as this viewer connects, before the store subscribes, and a
 * guardian cannot ask for it again. `heard` decodes one packet of the topic, or null.
 */
export function heldUntilHeard<P, M, S>(
  transport: Listens<P>,
  heard: (packet: P) => Heard<M, S> | null,
): (listener: TopicListener<M, S>) => () => void {
  const listeners = new Set<TopicListener<M, S>>();
  let held: Heard<M, S>[] | null = [];
  const tell = (h: Heard<M, S>) => listeners.forEach((l) => l(h.msg, h.from));
  const hear = (h: Heard<M, S>) => (held ? (held = [...held, h].slice(-HELD_MAX)) : tell(h));
  transport.listen((packet) => {
    const h = heard(packet);
    if (h) hear(h);
  });
  return (listener) => {
    listeners.add(listener);
    const waiting = held ?? [];
    held = null;
    waiting.forEach((h) => listener(h.msg, h.from));
    return () => void listeners.delete(listener);
  };
}
