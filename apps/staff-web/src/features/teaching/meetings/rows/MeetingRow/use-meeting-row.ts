import type { MeetingView } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import {
  copyText,
  endMeeting,
  MEETINGS_KEY,
  newMeetingLink,
} from '@/features/teaching/meetings/internal/internal-api';
import { meetingRowItems } from './meeting-row-items';
import type { RowDialog } from '@/features/teaching/meetings/rows/row-dialog.types';
import type { MeetingConfirm } from './MeetingRow.types';

const L = t.meetings.internal;

async function replaceLink(id: string) {
  const made = await newMeetingLink(id);
  await copyText(made.url);
  return made.url;
}

export function useMeetingRow(meeting: MeetingView) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<RowDialog | null>(null);
  const close = () => setDialog(null);
  const end = useMutation({
    mutationFn: endMeeting,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MEETINGS_KEY });
      close();
    },
  });
  const link = useMutation({ mutationFn: replaceLink, onSuccess: close });
  const confirms: Partial<Record<RowDialog, MeetingConfirm>> = {
    end: {
      title: L.endConfirm,
      description: L.endHint,
      yes: L.endYes,
      onYes: () => end.mutate(meeting.id),
      pending: end.isPending,
      failed: end.isError,
    },
    newLink: {
      title: L.newLinkConfirm,
      description: L.newLinkHint,
      yes: L.newLinkYes,
      onYes: () => link.mutate(meeting.id),
      pending: link.isPending,
      failed: link.isError,
    },
  };
  return {
    dialog,
    close,
    confirm: dialog ? confirms[dialog] : undefined,
    items: meetingRowItems(meeting, setDialog),
    menuLabel: t.common.rowActions.replace('{name}', meeting.title),
    url: link.data,
  };
}
