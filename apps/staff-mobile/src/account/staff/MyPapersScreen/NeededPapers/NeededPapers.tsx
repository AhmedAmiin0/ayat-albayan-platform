import { InsetGroup, ListRow, locale, Note, Section, t } from '@ab/mobile-kit';
import { paperKindName } from '@ab/shared';
import type { NeededPapersProps } from './NeededPapers.types';

/** The papers asked for and not there: a press starts sending that one. */
export function NeededPapers({ kinds, onPick }: NeededPapersProps) {
  if (kinds.length === 0) return null;
  return (
    <Section title={t.hr.phone.papers.needed}>
      <Note>{t.hr.phone.papers.neededHint}</Note>
      <InsetGroup>
        {kinds.map((kind) => (
          <ListRow
            key={kind.id}
            title={paperKindName(kind, locale)}
            accessibilityHint={t.hr.phone.papers.add}
            onPress={() => onPick(kind.id)}
          />
        ))}
      </InsetGroup>
    </Section>
  );
}
