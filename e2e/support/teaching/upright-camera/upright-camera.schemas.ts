import { z } from 'zod';

const box = z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() });

/** One tile as the browser laid it out, in its own pixels; `over`: what is painted on it. */
export const pictureSchema = z.object({
  tile: box,
  video: box,
  source: box.pick({ w: true, h: true }),
  fit: z.string(),
  mirrored: z.boolean(),
  over: z.array(box),
});
export type Box = z.infer<typeof box>;
export type Picture = z.infer<typeof pictureSchema>;
