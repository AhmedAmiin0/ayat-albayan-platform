import type { UserRole } from '@ab/catalog';
import { maskBody, maskPhones } from '@/common/rules/phone-mask';
import type { PushText } from '@/common/push/expo/expo-push';

interface EventWords {
  vars: Record<string, string | number>;
  title?: string;
}

const asWritten = (text: PushText): PushText => text;

/** A meeting link in the body stays whole, as it does in the chat. */
const withoutPhones = ({ title, body }: PushText): PushText => ({
  title: maskPhones(title),
  body: maskBody(body),
});

const READERS: ReadonlyMap<UserRole | null, (text: PushText) => PushText> = new Map([
  ['teacher', withoutPhones],
]);

/**
 * A notification has one text for all its readers, and people type numbers into what it quotes:
 * a teacher never sees a family's phone (docs/72 Part 7 item 6), whichever way it reaches her.
 */
export const textFor = (role: UserRole | null, text: PushText): PushText =>
  (READERS.get(role) ?? asWritten)(text);

const slotWithoutPhones = (value: string | number): string | number =>
  typeof value === 'number' ? value : maskBody(value);

/**
 * What an event quotes, before a lock screen shortens it: that leaves the end of a number standing,
 * or cuts one in two, and neither piece reads as a phone to textFor any more.
 */
export function wordsFor<E extends EventWords>(role: UserRole | null, event: E): E {
  if (role !== 'teacher') return event;
  const slots = Object.entries(event.vars).map(([k, v]) => [k, slotWithoutPhones(v)] as const);
  const title = event.title && { title: maskPhones(event.title) };
  return { ...event, ...title, vars: Object.fromEntries(slots) };
}
