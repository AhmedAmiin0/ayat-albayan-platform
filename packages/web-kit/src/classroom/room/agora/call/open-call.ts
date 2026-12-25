import type { MuteSource } from '@ab/schedule';
import { createClient } from 'agora-rtc-sdk-ng/esm';
import { createLife } from '@ab/web-kit/classroom/room/agora/life';
import {
  createLocalMedia,
  createSound,
  sizePictures,
  watchRemote,
  watchSpeakers,
} from '@ab/web-kit/classroom/room/agora/media';
import { AS_HOST, setUpSdk } from '@ab/web-kit/classroom/room/agora/sdk';
import { renewTokens } from '@ab/web-kit/classroom/room/agora/seat';
import { openLetters } from './call-letters';
import { openPeople } from './call-people';
import type { Call, CallEvents, CallOptions } from './call.types';

/** Builds a seat's call; nothing connects before `client.join`. */
export function openCall(options: CallOptions, events: CallEvents): Call {
  const { seat, api } = options;
  setUpSdk();
  const client = createClient(AS_HOST);
  const isCamera = (uid: number) => directory.byUid(uid) !== undefined;
  const fitPictures = sizePictures({ client, isCamera });
  const changed = () => {
    fitPictures();
    options.changed();
  };
  const life = createLife({ ask: api.token, changed, over: () => end() });
  const { directory, roster, share, isMine } = openPeople({
    ...options,
    changed,
    client,
    life,
    presence: events.presence,
  });
  const media = createLocalMedia({ client, changed });
  const sound = createSound(changed);
  const mute = async (source: MuteSource): Promise<void> => {
    const device = { microphone: media.mic, camera: media.camera }[source];
    if (!device.isOn()) return;
    await device.set(false);
    events.moderated({ source });
  };
  const me = { identity: seat.agora.identity, role: seat.role };
  const { wire, control } = openLetters({
    client,
    me,
    directory,
    data: events.data,
    mute,
    others: roster.senders,
  });

  const end = () => {
    [directory, roster, wire, sound, remote].forEach((part) => part.stop());
    media.close();
    share.close();
    void client.leave().catch(() => undefined);
  };
  const remote = watchRemote({ client, isMine, showed: roster.showed, changed });
  renewTokens(client, { token: api.token, refused: (error) => void life.refused(error) });
  client.on('connection-state-change', (state, _last, reason) => life.turned(state, reason));
  const speaks = watchSpeakers(client, changed);
  return { client, life, directory, roster, wire, control, media, share, sound, speaks };
}
