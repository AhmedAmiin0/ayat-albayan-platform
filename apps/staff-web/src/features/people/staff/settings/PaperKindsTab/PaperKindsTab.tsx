import { Card, EmptyState, Icon, QueryState } from '@ab/web-kit';
import { STAFF_TABLE_BOX, StaffTable } from '@/features/people/staff/StaffTable';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';
import { BackupCard } from './BackupCard';
import { KindDialog } from './KindDialog';
import { KindRow } from './KindRow';
import { hasNoKinds, KIND_HEADS } from './paper-kinds-tab.helpers';
import { usePaperKindsTab } from './use-paper-kinds-tab';

/** Board SetPapers: the kinds of papers, then the switch of their copy on Google Drive. */
export function PaperKindsTab(props: TabPageProps) {
  const { words, kinds, errorOf, dialog, row } = usePaperKindsTab(props);
  return (
    <div className="grid gap-4">
      <QueryState
        query={kinds}
        rows={5}
        errorText={words.loadError}
        isEmpty={hasNoKinds}
        empty={<EmptyState title={words.empty}>{words.emptyHint}</EmptyState>}
      >
        {({ items }) => (
          <Card className={STAFF_TABLE_BOX}>
            <StaffTable caption={words.caption} heads={KIND_HEADS}>
              {items.map((kind) => (
                <KindRow key={kind.id} kind={kind} error={errorOf(kind.id)} {...row} />
              ))}
            </StaffTable>
          </Card>
        )}
      </QueryState>
      <p className="flex items-center gap-2 text-sm text-ink-2">
        <Icon name="paperclip" className="text-ink-3" />
        {words.keepNote}
      </p>
      <BackupCard on={props.settings.papers_backup} />
      {dialog && <KindDialog {...dialog} />}
    </div>
  );
}
