import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import type { DeviceChoice, DeviceMemory } from '../model/device-memory.types';

// Unreadable storage means no choice yet; a failed save only shows the preview again.

const KEY = 'ab.room.devices';
/** The mark on what is kept now; versions without it also kept what was muted in a meeting. */
const LESSONS_ONLY = 2;
const storedSchema = z.object({
  mic: z.boolean().optional(),
  cam: z.boolean().optional(),
  v: z.number().optional(),
});

/** Only a microphone kept off is doubted: a camera kept off stays off. */
const choiceSchema = storedSchema.transform(({ mic, cam, v }): DeviceChoice =>
  mic || v !== undefined ? { mic, cam } : { cam },
);

const decodeJson: (text: string) => unknown = JSON.parse;

const parse = (raw: string | null): DeviceChoice | null => {
  try {
    return choiceSchema
      .nullable()
      .catch(null)
      .parse(decodeJson(raw ?? 'null'));
  } catch {
    return null;
  }
};

export const deviceMemory: DeviceMemory = {
  load: () => AsyncStorage.getItem(KEY).then(parse, () => null),
  save: (choice) =>
    AsyncStorage.setItem(KEY, JSON.stringify({ ...choice, v: LESSONS_ONLY })).catch(
      () => undefined,
    ),
};
