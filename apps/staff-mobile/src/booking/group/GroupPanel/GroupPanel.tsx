import { View } from 'react-native';
import { ErrorLine, space } from '@ab/mobile-kit';
import { FamilyInvoices } from './FamilyInvoices';
import { GroupSection } from './GroupSection';
import type { GroupPanelProps } from './GroupPanel.types';
import { useGroupPanel } from './use-group-panel';

/** R-PAY-03: other families' children join the child on file; a paid lesson takes each invoice. */
export function GroupPanel(props: GroupPanelProps) {
  const g = useGroupPanel(props);
  if (!g.open) return null;
  return (
    <View style={{ gap: space[4] }}>
      <GroupSection chatPhone={g.chatPhone} members={g.members} onAdd={g.add} onRemove={g.remove} />
      {g.withInvoices ? (
        <FamilyInvoices
          requestId={props.requestId}
          families={g.families}
          invoiceOf={g.invoiceOf}
          refusedOf={g.refusedOf}
          onChange={g.setInvoice}
        />
      ) : null}
      {g.error ? <ErrorLine message={g.error} /> : null}
    </View>
  );
}
