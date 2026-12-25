import { z } from 'zod';

/** `ask`: a child raises a hand and the teacher lets it speak. */
export const ROOM_SPEAKS = ['open', 'ask'] as const;
export const roomSpeakSchema = z.enum(ROOM_SPEAKS);
export type RoomSpeak = z.infer<typeof roomSpeakSchema>;

/** `on` is only a request in words: nobody's camera is switched on for them. */
export const ROOM_CAMERAS = ['choice', 'on', 'off'] as const;
export const roomCameraSchema = z.enum(ROOM_CAMERAS);
export type RoomCamera = z.infer<typeof roomCameraSchema>;
