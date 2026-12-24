import { Card, EmptyState, FormAlert, Icon, QueryState, t } from '@ab/web-kit';
import { stackedClass } from '@/components/data-table/stacked-class';
import { StaffTable } from '@/features/people/staff/StaffTable';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';
import { BackupCard } from './BackupCard';
import { KindDialog } from './KindDialog';
import { KindRow } from './KindRow';
import { KIND_HEADS } from './paper-kinds-tab.helpers';
import { usePaperKindsTab } from './use-paper-kinds-tab';

/** Board SetPapers: the kinds of papers, then the switch of their copy on Google Drive. */
export function PaperKindsTab(props: TabPageProps) {
  const K = t.hr.paperKinds;
  const { kinds, error, dialog, row } = usePaperKindsTab(props);
  return (
    <div className="grid gap-4">
      {error !== null && <FormAlert>{error}</FormAlert>}
      <QueryState
        query={kinds}
        rows={5}
        errorText={K.loadError}
        isEmpty={({ items }) => items.length === 0}
        empty={<EmptyState title={K.empty}>{K.emptyHint}</EmptyState>}
      >
        {({ items }) => (
          <Card className={stackedClass}>
            <StaffTable caption={K.caption} heads={KIND_HEADS}>
              {items.map((kind) => (
                <KindRow key={kind.id} kind={kind} {...row} />
              ))}
            </StaffTable>
          </Card>
        )}
      </QueryState>
      <p className="flex items-center gap-2 text-sm text-ink-2">
        <Icon name="paperclip" className="text-ink-3" />
        {K.keepNote}
      </p>
      <BackupCard on={props.settings.papers_backup} />
      {dialog && <KindDialog {...dialog} />}
    </div>
  );
}
