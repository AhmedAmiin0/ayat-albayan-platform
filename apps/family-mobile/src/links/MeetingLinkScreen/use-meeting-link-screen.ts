import { useMutation } from '@tanstack/react-query';
import { meetingPageUrl } from '@/links/link-path';
import { useOnceKnown } from '@/links/use-once-known';
import { followMeetingLink } from './follow-meeting-link';
import type { MeetingLinkScreenProps, MeetingLinkScreenView } from './MeetingLinkScreen.types';

/** Follows the link once it is known whether someone is signed in. */
export function useMeetingLinkScreen({ link }: MeetingLinkScreenProps): MeetingLinkScreenView {
  const { mutate, isError } = useMutation({
    mutationFn: (signedIn: boolean) => followMeetingLink(link, signedIn),
  });
  useOnceKnown(link.token, mutate);
  return { failed: isError, pageUrl: meetingPageUrl(link.token) };
}
