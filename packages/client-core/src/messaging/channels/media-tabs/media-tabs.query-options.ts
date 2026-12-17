import { channelMediaRoutes, type ChannelMediaPage } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { ChannelAudience } from '../channels';
import { channelMediaKeys } from './media-tabs.keys';
import type {
  ChannelMediaAsk,
  ChannelMediaPageAsk,
  ChannelMediaPagesOptions,
} from './media-tabs.types';

type MediaRead = (call: Call, ask: ChannelMediaPageAsk) => Promise<ChannelMediaPage>;

/** The chats with saved media: the teacher's and the family's (staff pages have none yet). */
const MEDIA_READS: Readonly<Record<ChannelAudience, MediaRead | null>> = {
  teacher: (call, { studentId, query }) =>
    call({ route: channelMediaRoutes.teacher, params: { studentId }, query }),
  portal: (call, { studentId, query }) =>
    call({ route: channelMediaRoutes.portal, params: { id: studentId }, query }),
  admin: null,
  sales: null,
};

/** Whether this audience's chat header offers the saved media screen. */
export const hasChannelMedia = (audience: ChannelAudience): boolean =>
  MEDIA_READS[audience] !== null;

/** Saved media read only once a minute: a new message invalidates the chat's key anyway. */
const MEDIA_STALE_MS = 60_000;

/** One tab's pages, newest first; a null next_before is the end. */
export function channelMediaPages(call: Call, ask: ChannelMediaAsk): ChannelMediaPagesOptions {
  const read = MEDIA_READS[ask.ref.audience];
  const { tab, group, tz } = ask;
  return {
    queryKey: channelMediaKeys.tab(ask.ref, tab, group),
    queryFn: ({ pageParam }) => {
      const query = { tab, group, tz, ...(pageParam ? { before: pageParam } : {}) };
      const studentId = ask.ref.studentId;
      return read ? read(call, { studentId, query }) : Promise.reject(new Error('no_media'));
    },
    initialPageParam: undefined,
    getNextPageParam: (last) => last.next_before ?? undefined,
    enabled: read !== null,
    staleTime: MEDIA_STALE_MS,
  };
}
