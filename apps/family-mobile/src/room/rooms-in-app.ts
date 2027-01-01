import { familyMeetingsOn, withReadDeadline } from '@ab/client-core';
import { nativeRoomQuery, useNativeRoom } from '@ab/mobile-kit/room';
import { publicConfigQuery, queryClient, usePublicConfig } from '@ab/mobile-kit';

/** How long a tap may wait for settings this phone has not read yet. */
const SETTINGS_READ_MS = 4_000;

/** As last read; a phone just updated or long unused has none saved, so it asks once. */
function settingsNow() {
  const query = { ...publicConfigQuery, staleTime: 'static', retry: false } as const;
  const read = withReadDeadline(() => queryClient.query(query), undefined, {
    timeoutMs: SETTINGS_READ_MS,
  });
  return read.catch(() => undefined);
}

/**
 * settings.family_meetings_in_app and LiveKit in this binary (an older APK opens rooms in the
 * browser): lessons open inside the app. False while LiveKit is still loading.
 */
export function useRoomsInApp(): boolean {
  const on = familyMeetingsOn(usePublicConfig());
  const native = useNativeRoom().data;
  return on && native != null;
}

/** The same, read at a tap (outside React); settings that cannot be read = off. */
export async function roomsInAppNow(): Promise<boolean> {
  const on = familyMeetingsOn(await settingsNow());
  return on && (await queryClient.query(nativeRoomQuery)) !== null;
}
