import { expect } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';

/** A teacher reads these as they were written. */
export const stays = (texts: readonly string[]): void =>
  expect(texts.map((text) => maskPhones(text))).toEqual(texts);
/** And of these she reads three dots. */
export const hidden = (texts: readonly string[]): void =>
  expect(texts.map((text) => maskPhones(text))).toEqual(texts.map(() => '•••'));
