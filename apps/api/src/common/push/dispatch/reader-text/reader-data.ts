import { id } from '@ab/core';
import { threadRefSchema } from '@ab/shared';
import type { UserRole } from '@ab/catalog';
import { z } from 'zod';
import { maskPhones } from '@/common/rules/phone-mask';

type PushData = Record<string, string>;
type Reading = (value: string) => string | null;

const asWritten = (data: PushData): PushData => data;

/** What opens a page or a lesson call: long runs of digits that a mask would break. */
const opaque = z.union([id(), z.iso.datetime({ offset: true }), threadRefSchema]);
const masked: Reading = (value) => (opaque.safeParse(value).success ? value : maskPhones(value));

/** By key: her apps open a chat by its ref, and a call by a token nobody can read a number from. */
const BY_KEY: ReadonlyMap<string, Reading> = new Map<string, Reading>([
  ['phone', () => null],
  ['token', (value) => value],
]);

const withoutPhones = (data: PushData): PushData =>
  Object.fromEntries(
    Object.entries(data).flatMap(([key, value]) => {
      const read = (BY_KEY.get(key) ?? masked)(value);
      return read === null ? [] : [[key, read] as const];
    }),
  );

const READERS: ReadonlyMap<UserRole | null, (data: PushData) => PushData> = new Map([
  ['teacher', withoutPhones],
]);

/**
 * An event has one data part for all its readers, and an inbox event names its chat by the family's
 * phone. A teacher's copy keeps what her apps navigate by and no number, an old row's too
 * (R-TCH-03).
 */
export const dataFor = (role: UserRole | null, data: PushData): PushData =>
  (READERS.get(role) ?? asWritten)(data);
