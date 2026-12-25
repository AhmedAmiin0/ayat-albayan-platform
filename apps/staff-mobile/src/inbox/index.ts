export { InboxScreen } from './screens/InboxScreen';
export { LeadDetailScreen } from './screens/LeadDetailScreen';
export { ThreadScreen } from './screens/ThreadScreen';
// docs/38: an Android share. The root /share gate hands it to its tree's chooser in the chat group.
export { ShareGate } from './thread/share/screen/ShareGate';
export { ShareScreen } from './thread/share/screen/ShareScreen';
export { shareRedirect } from './thread/share/share-redirect';
export { threadHref, threadReads } from './thread/hooks/thread-cache';
export { resumeInbox } from './thread/hooks/inbox-resume';
export { clockAt } from './shared/format';
export { StaffCalls } from './thread/calls/state/StaffCalls';
export { useInboxLive, useInboxRealtime } from './thread/live';
export { useInboxStore } from './thread/local';
export { clearInboxOnSignOut } from './sign-out';
// A screen over the chat fills its reply box wherever a text may go (chatMaySend).
export { appendComposerText } from './composer/draft-store';
// Message search on a student's details opened from a chat (docs/37).
export { MessageSearchRow } from './thread/anchor';
export { chatMaySend } from './thread/hooks/chat-window';
export { TemplateCreateScreen, TemplateEditScreen, TemplatesScreen } from './composer/templates';
export { useSendGate } from './shared/use-send-gate';
export { CrmListGate } from './leads/crm';
// docs/77 §8 «Contacts»: hidden while crm_contacts_enabled is off.
export {
  ContactForm,
  ContactScreen,
  ContactsScreen,
  FieldsScreen,
  ImportScreen,
  TagsScreen,
} from './leads/crm/contacts';
// docs/77-crm-automations-plan: hidden while crm_automations_enabled is off.
export { AutomationScreen, AutomationsScreen } from './leads/automations';
