import { usePermissions } from '@ab/mobile-kit';
import { MeetingsScreen } from '@/meetings';

/** Only the start buttons her meetings keys allow (docs/72 Part 7 item 8). */
export function TeacherMeetingsScreen() {
  const can = usePermissions();
  const allow = { instant: can('meetings.instant'), scheduled: can('meetings.write') };
  return <MeetingsScreen allow={allow} />;
}
