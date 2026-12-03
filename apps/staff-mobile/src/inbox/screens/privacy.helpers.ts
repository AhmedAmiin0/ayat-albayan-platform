import { screen } from '@testing-library/react-native';
import { z } from 'zod';

/** The number in every way it is written: grouped, bare, and its last four digits. */
export const SHOWN = ['+966 55 214 7730', '966552147730', '7730'];

/** Only a prop's plain data (strings, arrays, objects of them); functions and contexts drop. */
const TEST_NODE = Symbol.for('react.test.json');
const Tagged = z.object({ $$typeof: z.symbol() });
const isElement = (v: unknown): boolean => {
  const parsed = Tagged.safeParse(v);
  return parsed.success && parsed.data.$$typeof !== TEST_NODE;
};
// A list's raw rows are data, not what is shown.
const dropped = (key: string, v: unknown): boolean =>
  key === 'data' || typeof v === 'function' || isElement(v);
const plain = (key: string, v: unknown): unknown => (dropped(key, v) ? undefined : v);

/** Everything rendered: text and every prop (accessibility labels, hints, titles). */
export const readable = (): string => {
  try {
    return JSON.stringify(screen.toJSON(), plain);
  } catch {
    return '';
  }
};
