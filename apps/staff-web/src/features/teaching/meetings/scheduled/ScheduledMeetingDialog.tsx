import { useServerNow } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useViewerTz, Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { CreatedMeeting } from '@/features/teaching/meetings/internal/CreatedMeeting';
import { MeetingTitleField } from '@/features/teaching/meetings/internal/MeetingTitleField';
import { MEETINGS_KEY } from '@/features/teaching/meetings/internal/internal-api';
import type { PickedInvitee } from '@/features/teaching/meetings/invitees/invitee-list';
import { InviteePicker } from '@/features/teaching/meetings/invitees/InviteePicker';
import { createMeetingWith, meetingErrorText } from '@/features/teaching/meetings/invitees/meeting-invites-api';
import { createBody, defaultSchedule, scheduleIssue, type ScheduleValue } from './schedule-form';
import { ScheduleFields } from './ScheduleFields';

const L = t.meetingInvites;

interface Props {
  onClose: () => void;
  /** The viewer's zone; useViewerTz() by default. */
  tz?: string;
}

/** Times on the viewer's clock (R-MEET-01..03). */
export function ScheduledMeetingDialog({ onClose, tz: pinned }: Props) {
  const viewer = useViewerTz();
  const tz = pinned ?? viewer;
  const now = useServerNow();
  const [title, setTitle] = useState('');
  const [schedule, setSchedule] = useState<ScheduleValue>(() => defaultSchedule(now, tz));
  const [invitees, setInvitees] = useState<PickedInvitee[]>([]);
  const [requestId] = useState(() => crypto.randomUUID());
  const [issue, setIssue] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: createMeetingWith,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MEETINGS_KEY }),
  });
  const submit = () => {
    const problem = scheduleIssue(schedule, { now, tz });
    setIssue(problem && L.errors[problem]);
    const body = { title, invitees, clientRequestId: requestId, schedule: { value: schedule, tz } };
    if (!problem) create.mutate(createBody(body));
  };
  const made = create.data;
  const actions = made ? (
    <Button type="button" onClick={onClose}>{t.common.close}</Button>
  ) : (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>{t.common.cancel}</Button>
      <Button type="button" disabled={create.isPending} onClick={submit}>
        {create.isPending ? L.creating : L.create}
      </Button>
    </>
  );
  const head = { title: L.scheduleTitle, description: L.scheduleHint };
  return (
    <Dialog {...head} onClose={onClose} actions={actions}>
      {made ? (
        <CreatedMeeting made={made} />
      ) : (
        <div className="grid gap-4">
          <MeetingTitleField label={L.title} value={title} onChange={setTitle} />
          <ScheduleFields value={schedule} onChange={setSchedule} tz={tz} />
          <InviteePicker picked={invitees} onPicked={setInvitees} />
          {issue && <FormAlert>{issue}</FormAlert>}
          {create.isError && (
            <FormAlert>{meetingErrorText(create.error, t.meetings.internal.error)}</FormAlert>
          )}
        </div>
      )}
    </Dialog>
  );
}
