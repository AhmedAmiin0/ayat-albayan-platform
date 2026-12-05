import { router } from 'expo-router';
import { allowedRows } from '@/core/auth/route-permissions';
import { t, ListRow, InsetGroup, Section } from '@ab/mobile-kit';
import type { Can } from '@ab/mobile-kit';
import { salesRows } from './sales-rows';

/** The sales section (docs/16): only the rows `can` allows; nothing left means no section. */
export function SalesSection({ can = () => true }: { can?: Can }) {
  const shown = allowedRows(can, salesRows());
  if (shown.length === 0) return null;
  return (
    <Section title={t.sales.mobile.section}>
      <InsetGroup>
        {shown.map((r) => (
          <ListRow key={r.href} title={r.title} onPress={() => router.push(r.href)} />
        ))}
      </InsetGroup>
    </Section>
  );
}
