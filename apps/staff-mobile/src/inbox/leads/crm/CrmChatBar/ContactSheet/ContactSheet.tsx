import { View } from 'react-native';
import { AppText, Sheet, space, t, type, useTheme } from '@ab/mobile-kit';
import type { ContactSheetProps } from './ContactSheet.types';
import { ContactPanel } from '@/inbox/leads/crm/contacts/ContactPanel';
import { ContactSection } from './ContactSection';
import { DealsBlock } from './DealsBlock';
import { useContactSheet } from './use-contact-sheet';

/**
 * The contact: linked channels, its tags and fields, its deals (custom pipelines only), the team's
 * notes and the coming lessons; no money.
 */
export function ContactSheet(props: ContactSheetProps) {
  const { color } = useTheme();
  const sheet = useContactSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      testID="crm-contact"
      label={t.crm.inbox.screen.contactTitle}
      title={t.crm.inbox.screen.contactTitle}
      scroll
    >
      <View style={{ gap: space[4], padding: space[4] }}>
        <ContactSection title={t.crm.inbox.screen.linkedChannels} empty="" lines={[]}>
          <AppText testID="crm-identity" style={{ fontSize: type.size.sm, color: color.ink }}>
            {sheet.identity}
          </AppText>
        </ContactSection>
        <ContactPanel thread={props.thread} open={props.open} />
        <DealsBlock
          open={props.open}
          id={props.id}
          teacher={sheet.teacher}
          onOpen={sheet.openDeal}
        />
        <ContactSection
          title={t.crm.inbox.screen.notesTitle}
          empty={t.crm.inbox.screen.noNotes}
          lines={sheet.notes}
        />
        <ContactSection
          title={t.crm.inbox.screen.lessonsTitle}
          empty={t.crm.inbox.screen.noLessons}
          lines={sheet.lessons}
        />
      </View>
    </Sheet>
  );
}
