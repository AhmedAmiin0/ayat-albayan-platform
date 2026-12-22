import { View } from 'react-native';
import { AppText, Avatar, Button, space, t, type, useTheme } from '@ab/mobile-kit';
import { ContactChip } from '@/inbox/leads/crm/contacts/parts/ContactChip';
import type { ContactHeadProps } from './ContactHead.types';

/** The name, where it comes from, type, stage, owner and today's record screens. */
export function ContactHead(props: ContactHeadProps) {
  const { color } = useTheme();
  const owner = props.owner ?? t.crm.contacts.common.noOwner;
  return (
    <View style={{ alignItems: 'center', gap: space[2] }}>
      <Avatar name={props.name} id={props.id} size="lg" decorative />
      <AppText style={{ fontSize: type.size.h4, color: color.ink }}>{props.name}</AppText>
      <AppText testID="contact-source" style={{ fontSize: type.size.sm, color: color.ink3 }}>
        {props.source}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[1] }}>
        <ContactChip label={props.type} testID="contact-type" />
        {props.stage ? <ContactChip label={props.stage} testID="contact-stage" /> : null}
      </View>
      <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>
        {t.crm.contacts.phone.contact.owner.replace('{name}', owner)}
      </AppText>
      {props.links.map((link) => (
        <Button
          key={link.key}
          label={link.label}
          onPress={() => props.onGo(link.href)}
          variant="secondary"
        />
      ))}
    </View>
  );
}
