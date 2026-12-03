import type { Json } from '@ab/db';
import { z } from 'zod';

/** An RPC result that is not a plain object reads as empty. */
const rpcObject = z.record(z.string(), z.unknown()).catch({});

export const rpcField = (data: Json, key: string): unknown => rpcObject.parse(data)[key];
