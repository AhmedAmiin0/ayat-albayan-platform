import { z } from 'zod';

const decodeJson: (text: string) => unknown = JSON.parse;

type JsonText<T extends z.ZodType> = z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform>, T>;

/** A JSON text column read back through `schema` (the store's rows are boundary data too). */
export const jsonText = <T extends z.ZodType>(schema: T): JsonText<T> =>
  z.string().transform(decodeJson).pipe(schema);
