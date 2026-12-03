import { z } from 'zod';

const httpDate = z.string().pipe(z.coerce.date());

/** Server minus device time from an answer's Date header; null with none or a bad one. */
export function offsetFrom(dateHeader: string | null, receivedAtMs: number): number | null {
  const parsed = httpDate.safeParse(dateHeader);
  return parsed.success ? parsed.data.getTime() - receivedAtMs : null;
}
