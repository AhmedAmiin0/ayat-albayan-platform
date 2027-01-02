import { E164_RE } from '@ab/core';
import { z } from 'zod';
import { THREAD_REF_RE } from '../../messaging';
import type { Data } from './web-path.types';

/** One reader per kind of value: null unless the row's data holds a valid one. */
const reader = (schema: z.ZodType<string>) => (data: Data, key: string) =>
  schema.safeParse(data?.[key]).data ?? null;

const phoneAt = reader(z.string().regex(E164_RE));
const threadRefAt = reader(z.string().regex(THREAD_REF_RE));

export const field = reader(z.string());
export const uuid = reader(z.guid());
export const phone = (data: Data): string | null => phoneAt(data, 'phone');
export const threadRef = (data: Data): string | null => threadRefAt(data, 'thread_ref');
