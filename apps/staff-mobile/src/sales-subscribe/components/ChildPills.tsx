import type { SalesFamilyStudent } from '@ab/shared';
import { t, FilterPills, ltr, Section } from '@ab/mobile-kit';

interface ChildPillsProps {
  students: readonly SalesFamilyStudent[];
  /** '' = none picked yet (more than one of hers in the family). */
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}

/** Only her own students of the family. */
export function ChildPills({ students, value, onChange, disabled }: ChildPillsProps) {
  return (
    <Section title={t.salesMoney.pickChild}>
      <FilterPills
        wrap
        role="radiogroup"
        accessibilityLabel={t.salesMoney.pickChild}
        items={students.map((s) => ({
          value: s.id,
          label: `${s.name} · ${ltr(s.code)}`,
          disabled,
        }))}
        value={value}
        onChange={onChange}
      />
    </Section>
  );
}
