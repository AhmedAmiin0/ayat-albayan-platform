import { channelMediaPages, mediaGroups } from '@ab/client-core';
import { CHANNEL_MEDIA_GROUPINGS, CHANNEL_MEDIA_TABS } from '@ab/shared';
import type { ChannelMediaGrouping, ChannelMediaTab } from '@ab/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { call } from '@ab/web-kit/lib/http/api';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ChannelMediaDialogProps } from './ChannelMediaDialog.types';

const m = t.studentChannel.mediaTabs;
const TABS = CHANNEL_MEDIA_TABS.map((value) => ({ value, label: m.tabs[value] }));
const GROUPINGS = CHANNEL_MEDIA_GROUPINGS.map((value) => ({ value, label: m.groupings[value] }));

/** The chosen tab and grouping, and that tab's pages, newest first. */
export function useChannelMediaDialog({ refs, tz }: ChannelMediaDialogProps) {
  const [tab, setTab] = useState<ChannelMediaTab>('photos');
  const [group, setGroup] = useState<ChannelMediaGrouping>('by_lesson');
  const query = useInfiniteQuery(channelMediaPages(call, { ref: refs, tab, group, tz }));
  const groups = mediaGroups(query.data?.pages);
  const more = {
    has: query.hasNextPage,
    loading: query.isFetchingNextPage,
    load: () => void query.fetchNextPage(),
  };
  const empty = query.isSuccess && groups.length === 0;
  const choice = { tabs: TABS, groupings: GROUPINGS, tab, setTab, group, setGroup };
  const retry = () => void query.refetch();
  return { ...choice, words: m, query, groups, more, empty, retry, retryLabel: t.common.retry };
}
