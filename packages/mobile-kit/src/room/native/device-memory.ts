import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import type { DeviceChoice, DeviceMemory } from '../model/device-memory.types';

// Unreadable storage means no choice yet; a failed save only shows the preview again.

const KEY = 'ab.room.devices';
const choiceSchema = z.object({ mic: z.boolean(), cam: z.boolean().optional() });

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
  save: (choice) => AsyncStorage.setItem(KEY, JSON.stringify(choice)).catch(() => undefined),
};
