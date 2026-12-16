import { channelMediaPages, mediaGroups } from '@ab/client-core';
import { CHANNEL_MEDIA_GROUPINGS, CHANNEL_MEDIA_TABS } from '@ab/shared';
import type { ChannelMediaGrouping, ChannelMediaTab } from '@ab/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useClockCycle } from '../../../../lib/clock/clock-store/clock-store';
import { phoneTz } from '../../../../lib/clock/phone-tz';
import { call } from '../../../../lib/http/api';
import { t } from '../../../../lib/i18n/i18n';
import { locale } from '../../../../lib/i18n/locale';
import { usePagedQuery } from '../../../../lib/query/paged-query/paged-query';
import { openOutside } from '../../../attach/open-outside';
import { mediaRows } from './channel-media-sheet.helpers';
import type { ChannelMediaSheetProps } from './ChannelMediaSheet.types';

const m = t.studentChannel.mediaTabs;
const TABS = CHANNEL_MEDIA_TABS.map((value) => ({ value, label: m.tabs[value] }));
const GROUPINGS = CHANNEL_MEDIA_GROUPINGS.map((value) => ({ value, label: m.groupings[value] }));
const none = () => [];

/** The chosen tab and grouping, that tab's pages as one flat list, and how a row opens. */
export function useChannelMediaSheet({ refs, open }: ChannelMediaSheetProps) {
  const [tab, setTab] = useState<ChannelMediaTab>('photos');
  const [group, setGroup] = useState<ChannelMediaGrouping>('by_lesson');
  const cycle = useClockCycle();
  const tz = phoneTz();
  const options = channelMediaPages(call, { ref: refs, tab, group, tz });
  const query = useInfiniteQuery({ ...options, enabled: open && options.enabled });
  const rows = mediaRows(mediaGroups(query.data?.pages), { tz, locale, cycle, words: m });
  const paged = { ...usePagedQuery(query, none), items: rows };
  const choice = { tabs: TABS, groupings: GROUPINGS, tab, setTab, group, setGroup };
  return { ...choice, words: m, paged, onOpen: openOutside };
}
