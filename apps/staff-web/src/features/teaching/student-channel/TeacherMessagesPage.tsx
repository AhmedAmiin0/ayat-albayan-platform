import { useQuery } from '@tanstack/react-query';
import {
  Cartouche,
  EmptyState,
  ListSkeleton,
  Button,
  FormAlert,
  PageHead,
  t,
  useViewerTz,
  teacherChannelsQuery,
  ChannelThread,
} from '@ab/web-kit';
import { TeacherChannelList } from './TeacherChannelList';

interface Props {
  /** ?student= (a push opens it); null = the list alone on a phone, the first prompt when wide. */
  studentId: string | null;
  onPick: (studentId: string | null) => void;
}

/** The asked-for student when the list holds them; else none is open. */
const pickedOf = (
  rows: readonly { student_id: string }[],
  studentId: string | null,
): string | null => (rows.some((r) => r.student_id === studentId) ? studentId : null);

const HIDDEN = 'max-shell:hidden';
/** On a phone only one pane shows: the thread once a student is open, else the list. */
const PANES = {
  open: { list: HIDDEN, thread: undefined },
  closed: { list: undefined, thread: HIDDEN },
} as const;
const panesOf = (picked: string | null) => PANES[picked ? 'open' : 'closed'];

/** Family channels (docs/31 §2); on a phone list and thread take turns, side by side from 900px. */
export function TeacherMessagesPage({ studentId, onPick }: Props) {
  const tz = useViewerTz();
  const list = useQuery(teacherChannelsQuery);
  const rows = list.data ?? [];
  const picked = pickedOf(rows, studentId);
  const panes = panesOf(picked);
  return (
    <>
      <PageHead>
        <Cartouche>{t.studentChannel.title}</Cartouche>
      </PageHead>
      {list.isPending && <ListSkeleton />}
      {list.isError && <FormAlert>{t.studentChannel.loadFailed}</FormAlert>}
      {list.data?.length === 0 && (
        <EmptyState title={t.studentChannel.listEmpty}>{t.studentChannel.listEmptyHint}</EmptyState>
      )}
      {rows.length > 0 && (
        <div className="grid gap-4 shell:grid-cols-[280px_1fr]">
          <div className={panes.list}>
            <TeacherChannelList rows={rows} selected={picked} onPick={onPick} />
          </div>
          <div className={panes.thread}>
            {picked ? (
              <div className="grid gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="justify-self-start shell:hidden"
                  onClick={() => onPick(null)}
                >
                  {t.studentChannel.back}
                </Button>
                <ChannelThread
                  key={picked}
                  refs={{ audience: 'teacher', studentId: picked }}
                  tz={tz}
                  named
                />
              </div>
            ) : (
              <p className="text-sm text-ink-3">{t.studentChannel.pick}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
