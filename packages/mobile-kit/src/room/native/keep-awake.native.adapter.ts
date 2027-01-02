import { requireOptionalNativeModule } from 'expo';
import type { ScreenAwake } from '../model/room-ports.types';

const TAG = 'ab-room';

interface NativeKeepAwake {
  activate: (tag: string) => Promise<unknown>;
  deactivate: (tag: string) => Promise<unknown>;
}

const quietly = (run: () => Promise<unknown>): void =>
  void Promise.resolve()
    .then(run)
    .catch(() => undefined);

const NONE: ScreenAwake = { keepOn: () => undefined, allowOff: () => undefined };

/**
 * expo-keep-awake's native module, linked in every build because expo depends on it, so this
 * ships over the air; a build without it keeps the phone's own screen timeout.
 */
export function nativeKeepAwake(): ScreenAwake {
  const native = requireOptionalNativeModule<NativeKeepAwake>('ExpoKeepAwake');
  if (!native) return NONE;
  return {
    keepOn: () => quietly(() => native.activate(TAG)),
    allowOff: () => quietly(() => native.deactivate(TAG)),
  };
}
