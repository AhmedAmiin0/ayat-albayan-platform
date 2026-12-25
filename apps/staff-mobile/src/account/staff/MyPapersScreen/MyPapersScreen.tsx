import { Button, Note, Notice, t } from '@ab/mobile-kit';
import { ReadWait } from '@/core/ui/feedback/ReadWait';
import { RefreshPage } from '@/core/ui/layout/RefreshPage';
import { HeldPapers } from './HeldPapers';
import type { MyPapersScreenProps } from './MyPapersScreen.types';
import { NeededPapers } from './NeededPapers';
import { SendPaper } from './SendPaper';
import { useMyPapersScreen } from './use-my-papers-screen';

/** The signed-in person's own papers: what is there, what is missing, and sending one. */
export function MyPapersScreen(props: MyPapersScreenProps) {
  const s = useMyPapersScreen(props);
  return (
    <RefreshPage
      ref={s.bodyRef}
      title={t.hr.phone.papers.title}
      onBack={s.back}
      busy={s.sending.isPending}
      refreshing={s.pull.refreshing}
      onRefresh={s.pull.onRefresh}
    >
      {s.state === null ? (
        <>
          {s.sent ? <Notice message={t.hr.phone.papers.sent} /> : null}
          {s.canSend ? <Button label={t.hr.phone.papers.add} onPress={s.startSending} /> : null}
          {s.formKind === null ? null : (
            <SendPaper
              key={s.formKind}
              kinds={s.kinds}
              firstKind={s.formKind}
              sending={s.sending}
              onCancel={s.closeForm}
            />
          )}
          <NeededPapers kinds={s.needed} onPick={s.openForm} />
          <HeldPapers papers={s.papers} />
        </>
      ) : (
        <ReadWait
          state={s.state}
          off={t.hr.phone.papers.off}
          missing={t.hr.phone.papers.none}
          onRetry={s.retry}
        />
      )}
      {s.reviews ? <Note>{t.hr.phone.papers.officeHint}</Note> : null}
    </RefreshPage>
  );
}
