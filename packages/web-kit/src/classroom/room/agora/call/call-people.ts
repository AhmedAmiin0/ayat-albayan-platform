import { createDirectory } from '@ab/web-kit/classroom/room/agora/people';
import { createRoster } from '@ab/web-kit/classroom/room/agora/people/roster';
import { isRefusal } from '@ab/web-kit/classroom/room/agora/seat';
import { createShare } from '@ab/web-kit/classroom/room/agora/share';
import { mayShare } from '@ab/web-kit/classroom/room/agora/snapshot';
import type { CallPeople, PeopleOptions } from './call.types';

/** Who is here, and my share: the api's list says whether I may still show it. */
export function openPeople(options: PeopleOptions): CallPeople {
  const { seat, api, client, life, presence, changed } = options;
  const me = () => directory.byUid(seat.agora.uid);
  const refused = (error: unknown) => void life.refused(error);
  const share = createShare({ seat, grant: api.screen, refused, changed });
  // After a page reload the last one stays in the channel for some seconds: hidden too.
  const isMine = (uid: number) => share.isMine(uid) || me()?.screen_uid === uid;
  const directory = createDirectory({
    load: api.people,
    final: (error) => life.refused(error) || isRefusal(error),
    changed: () => {
      roster.named();
      if (!mayShare({ person: me(), role: seat.role })) void share.stop();
      changed();
    },
  });
  const roster = createRoster({ directory, isMine, presence, changed });
  client.on('user-joined', ({ uid }) => {
    roster.came(Number(uid));
    changed();
  });
  client.on('user-left', ({ uid }) => {
    roster.left(Number(uid));
    changed();
  });
  return { directory, roster, share, isMine };
}
