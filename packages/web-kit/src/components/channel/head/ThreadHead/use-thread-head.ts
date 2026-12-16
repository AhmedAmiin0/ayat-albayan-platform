import { hasChannelMedia, headerPeople, threadMessages } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ThreadHeadProps } from './ThreadHead.types';

/** The header's people (four names then the viewer) and the saved media screen, where it exists. */
export function useThreadHead({ pages, refs }: ThreadHeadProps) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const people = headerPeople({
    participants: pages[0]?.participants ?? [],
    messages: threadMessages(pages),
    you: t.studentChannel.you,
  });
  return {
    people,
    face: people.teacher ?? people.others[0],
    media: hasChannelMedia(refs.audience),
    mediaOpen,
    openMedia: () => setMediaOpen(true),
    closeMedia: () => setMediaOpen(false),
  };
}
