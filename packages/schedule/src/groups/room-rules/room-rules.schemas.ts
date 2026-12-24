import { z } from 'zod';

/** `ask`: a child raises a hand and the teacher lets it speak. */
export const roomSpeakSchema = z.enum(['open', 'ask']);
export type RoomSpeak = z.infer<typeof roomSpeakSchema>;

/** `on` is only a request in words: nobody's camera is switched on for them. */
export const roomCameraSchema = z.enum(['choice', 'on', 'off']);
export type RoomCamera = z.infer<typeof roomCameraSchema>;
