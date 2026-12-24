import { Button, Note, Notice, t } from '@ab/mobile-kit';
import { ReadWait } from '@/core/ui/feedback/ReadWait';
import { RefreshPage } from '@/core/ui/layout/RefreshPage';
import { HeldPapers } from './HeldPapers';
import type { MyPapersScreenProps } from './MyPapersScreen.types';
import { NeededPapers } from './NeededPapers';
import { SendPaper } from './SendPaper';
import { useMyPapersScreen } from './use-my-papers-screen';

const M = t.hr.phone.papers;

/** The signed-in person's own papers: what is there, what is missing, and sending one. */
export function MyPapersScreen(props: MyPapersScreenProps) {
  const s = useMyPapersScreen(props);
  const [firstKind] = s.kinds;
  return (
    <RefreshPage title={M.title} onBack={s.back} refreshing={s.refreshing} onRefresh={s.refresh}>
      {s.state === null ? (
        <>
          {s.sent ? <Notice message={M.sent} /> : null}
          {s.formKind === null && firstKind !== undefined ? (
            <Button label={M.add} onPress={() => s.openForm(firstKind.id)} />
          ) : null}
          {s.formKind === null ? null : (
            <SendPaper key={s.formKind} kinds={s.kinds} firstKind={s.formKind} onSent={s.onSent} />
          )}
          <NeededPapers kinds={s.needed} onPick={s.openForm} />
          <HeldPapers papers={s.papers} />
        </>
      ) : (
        <ReadWait state={s.state} off={M.off} missing={M.none} onRetry={s.refresh} />
      )}
      {s.reviews ? <Note>{M.officeHint}</Note> : null}
    </RefreshPage>
  );
}
