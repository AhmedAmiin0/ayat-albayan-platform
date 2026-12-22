import { View } from 'react-native';
import { Avatar, ListRow, space } from '@ab/mobile-kit';
import { ContactChip } from '@/inbox/leads/crm/contacts/parts/ContactChip';
import type { RowBodyProps } from './RowBody.types';

/** As the inbox phone list: initials on the person's tone, name, number, chips, owner and day. */
export function RowBody(p: RowBodyProps) {
  return (
    <ListRow
      leading={<Avatar name={p.name} id={p.id} decorative />}
      title={p.name}
      meta={p.reach}
      subtitle={p.line}
      tags={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[1] }}>
          <ContactChip label={p.type} testID="contact-type" />
          {p.stage ? <ContactChip label={p.stage} testID="contact-stage" /> : null}
          {p.tags.map((tag) => (
            <ContactChip key={tag.id} label={tag.label} tone={tag.tone} testID="contact-tag" />
          ))}
        </View>
      }
      onPress={p.onPress}
    />
  );
}
