import { Button, ConfirmSwitchDialog, RowMenu, t } from '@ab/web-kit';
import { MeetingLinkBox } from '@/features/teaching/meetings/rows/MeetingLinkBox';
import { MeetingRowDialogs } from '@/features/teaching/meetings/rows/MeetingRowDialogs';
import { MeetingRowInfo } from '@/features/teaching/meetings/rows/MeetingRowInfo';
import type { MeetingRowProps } from './MeetingRow.types';
import { useMeetingRow } from './use-meeting-row';

/** Join only inside its window (can_join); management for its creator or an admin. */
export function MeetingRow({ meeting, tz }: MeetingRowProps) {
  const row = useMeetingRow(meeting);
  return (
    <li className="grid gap-2 border-b border-rule py-3">
      <div className="flex flex-wrap items-center gap-2">
        <MeetingRowInfo meeting={meeting} tz={tz} />
        <div className="ms-auto flex items-center gap-2">
          {meeting.can_join && (
            <Button asChild variant="primary">
              <a href={`/meeting/${meeting.id}`}>{t.meetingInvites.list.enter}</a>
            </Button>
          )}
          <RowMenu label={row.menuLabel} items={row.items} />
        </div>
      </div>
      {row.url && <MeetingLinkBox url={row.url} note={t.meetings.internal.copied} />}
      {row.confirm && <ConfirmSwitchDialog {...row.confirm} onClose={row.close} />}
      <MeetingRowDialogs meeting={meeting} open={row.dialog} tz={tz} onClose={row.close} />
    </li>
  );
}
