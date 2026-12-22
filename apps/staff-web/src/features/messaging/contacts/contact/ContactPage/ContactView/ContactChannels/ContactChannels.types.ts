import type { contactView } from '@/features/messaging/contacts/contact/ContactPage/ContactView/contact-view.helpers';

export interface ContactChannelsProps {
  channels: ReturnType<typeof contactView>['channels'];
}
