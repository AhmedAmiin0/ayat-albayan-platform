import { Cartouche, EmptyState, ListSkeleton, Button, FormAlert, PageHead, t } from '@ab/web-kit';
import { TeacherChannelList } from '@/features/teaching/student-channel/TeacherChannelList';
import { TeacherLiveBar } from '@/features/teaching/student-channel/TeacherLiveBar';
import { TeacherThread } from '@/features/teaching/student-channel/TeacherThread';
import type { TeacherMessagesPageProps } from './TeacherMessagesPage.types';
import { useTeacherMessagesPage } from './use-teacher-messages-page';

/** Family channels (docs/31 §2); on a phone list and thread take turns, side by side from 900px. */
export function TeacherMessagesPage(p: TeacherMessagesPageProps) {
  const v = useTeacherMessagesPage(p);
  return (
    <>
      <PageHead>
        <Cartouche>{t.studentChannel.title}</Cartouche>
      </PageHead>
      {v.loading && <ListSkeleton />}
      {v.failed && <FormAlert>{t.studentChannel.loadFailed}</FormAlert>}
      {v.empty && (
        <EmptyState title={t.studentChannel.listEmpty}>{t.studentChannel.listEmptyHint}</EmptyState>
      )}
      <TeacherLiveBar rows={v.rows} tz={v.tz} selected={v.picked} />
      {v.rows.length > 0 && (
        <div className="grid gap-4 shell:grid-cols-[280px_1fr]">
          <div className={v.picked ? 'max-shell:hidden' : undefined}>
            <TeacherChannelList rows={v.rows} selected={v.picked} onPick={p.onPick} live={v.live} />
          </div>
          <div className={v.picked ? undefined : 'max-shell:hidden'}>
            {v.picked ? (
              <div className="grid gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="justify-self-start shell:hidden"
                  onClick={() => p.onPick(null)}
                >
                  {t.studentChannel.back}
                </Button>
                <TeacherThread key={v.picked} studentId={v.picked} tz={v.tz} />
              </div>
            ) : (
              <EmptyState title={t.studentChannel.pick} />
            )}
          </div>
        </div>
      )}
    </>
  );
}
