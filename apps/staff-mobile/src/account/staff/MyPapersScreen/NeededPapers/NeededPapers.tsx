import { InsetGroup, ListRow, locale, Note, Section, t } from '@ab/mobile-kit';
import { paperKindName } from '@ab/shared';
import type { NeededPapersProps } from './NeededPapers.types';

const M = t.hr.phone.papers;

/** The papers asked for and not there: a press starts sending that one. */
export function NeededPapers({ kinds, onPick }: NeededPapersProps) {
  if (kinds.length === 0) return null;
  return (
    <Section title={M.needed}>
      <Note>{M.neededHint}</Note>
      <InsetGroup>
        {kinds.map((kind) => (
          <ListRow
            key={kind.id}
            title={paperKindName(kind, locale)}
            accessibilityHint={M.add}
            onPress={() => onPick(kind.id)}
          />
        ))}
      </InsetGroup>
    </Section>
  );
}
