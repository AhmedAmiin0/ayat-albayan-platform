import { t } from '../../../../lib/i18n/i18n';
import { Section, SwitchRow } from '../../../../ui';
import type { PermSwitchesProps } from './PermSwitches.types';
import { usePermSwitches } from './use-perm-switches';

/** The teacher's switches: the student may point and shade, the students follow her page. */
export function PermSwitches(props: PermSwitchesProps) {
  const p = usePermSwitches(props);
  return (
    <Section title={t.mushaf.perms.title}>
      <SwitchRow
        label={t.mushaf.perms.student}
        testID="mushaf-perm-student"
        value={p.studentPerm}
        onChange={p.allow}
      />
      <SwitchRow
        label={t.mushaf.perms.follow}
        testID="mushaf-follow"
        value={p.follow}
        onChange={p.setFollow}
      />
    </Section>
  );
}
