import {
  EmptyState,
  ErrorLine,
  InsetGroup,
  ListRow,
  Note,
  Section,
  StatusChip,
  t,
} from '@ab/mobile-kit';
import type { HeldPapersProps } from './HeldPapers.types';
import { useHeldPapers } from './use-held-papers';

const M = t.hr.phone.papers;

/** The papers that are there, each with its state as a word; a press opens one. */
export function HeldPapers(props: HeldPapersProps) {
  const view = useHeldPapers(props);
  return (
    <Section title={M.held}>
      {view.problem === null ? null : <ErrorLine message={view.problem} />}
      {view.opening ? <Note alert>{M.opening}</Note> : null}
      {view.rows.length === 0 ? <EmptyState title={M.empty} /> : null}
      <InsetGroup>
        {view.rows.map((row) => (
          <ListRow
            key={row.id}
            title={row.name}
            subtitle={row.note}
            trailing={<StatusChip {...row.chip} size="sm" />}
            accessibilityHint={row.hint}
            onPress={() => view.open(row.id)}
          />
        ))}
      </InsetGroup>
      {view.anyWaiting ? <Note>{M.waitingNote}</Note> : null}
    </Section>
  );
}
