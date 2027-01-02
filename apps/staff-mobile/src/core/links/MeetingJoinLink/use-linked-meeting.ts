import { meetingByLinkQueryOptions } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import type { StaffMeetingLink } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useReturnedAt } from '@/core/links/use-returned-at';
import type { LinkedMeeting } from './MeetingJoinLink.types';

/**
 * The meeting a link names, for whoever is signed in: looked up by its token, or named by its id
 * already. An id asks the api nothing, so the return to the app is what counts as a newer press.
 */
export function useLinkedMeeting(link: StaffMeetingLink, signedIn: boolean): LinkedMeeting {
  const enabled = signedIn && link.by === 'token';
  const read = useQuery({ ...meetingByLinkQueryOptions(call, link.key), enabled });
  const returnedAt = useReturnedAt();
  const named = {
    id: { id: link.key, answeredAt: returnedAt },
    token: { id: read.data?.id ?? null, answeredAt: read.dataUpdatedAt },
  }[link.by];
  return {
    id: signedIn ? named.id : null,
    answeredAt: named.answeredAt,
    error: read.isFetching ? null : read.error,
    retry: () => void read.refetch(),
  };
}
