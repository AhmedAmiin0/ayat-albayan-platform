import { maskPhones } from '@/common/rules/phone-mask';
import type { ChannelActor } from '@/modules/teaching/student-channels/channel-access';
import type { ChannelViewer } from '@/modules/teaching/student-channels/reads/channel-read-state';

/** A teacher never reads a family's phone (docs/72 Part 7 item 6); the family and staff do. */
export const masksPhones = (actor: ChannelActor): boolean =>
  actor.mode === 'participant' && actor.role === 'teacher';

export const viewerOf = (actor: ChannelActor, channelId: string): ChannelViewer => ({
  profileId: actor.profileId,
  studentId: actor.studentId,
  channelId,
  masked: masksPhones(actor),
});

/** The names a masked viewer reads: each without its phone-like runs. */
export const namesFor = (
  names: ReadonlyMap<string, string>,
  viewer: Pick<ChannelViewer, 'masked'>,
): ReadonlyMap<string, string> =>
  viewer.masked === true ? new Map([...names].map(([id, name]) => [id, maskPhones(name)])) : names;
