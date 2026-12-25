import { InsetGroup, ListRow, Section, t } from '@ab/mobile-kit';
import type { StaffSectionProps } from './StaffSection.types';
import { useStaffSection } from './use-staff-section';

/** «My work» on the account page: a row for each part of it that is built. */
export function StaffSection(props: StaffSectionProps) {
  const view = useStaffSection(props);
  if (view === null) return null;
  return (
    <Section title={t.hr.phone.papers.section}>
      <InsetGroup>
        <ListRow title={t.hr.phone.papers.title} subtitle={view.papers} onPress={view.openPapers} />
      </InsetGroup>
    </Section>
  );
}
