import { setSetting } from '../core/messages';

/** The chat mode opens one teacher chat page (docs/71 Part 2): in-app messages need app mode. */
const APP_MODE_PAGES: readonly string[] = ['/teacher/messages'];

const STAFF_PAGES = [
  '/admin/staff',
  '/admin/staff/:staff',
  '/admin/staff/:staff?tab=papers',
  '/admin/staff/departments',
  '/admin/settings/hr',
  '/admin/settings/hr?tab=papers',
  '/admin/settings/hr?tab=departments',
];

/** The switches that start off, each with the pages that need it on to show their content. */
const SWITCHES: readonly (readonly [key: string, pages: readonly string[]])[] = [
  ['crm_contacts_enabled', ['/admin/contacts']],
  ['hr_enabled', STAFF_PAGES],
  ['hr_staff_file_enabled', STAFF_PAGES],
];

/** Turns on what the page needs and the rest off, as they start; with no page, all of it off. */
export async function switchPartsFor(path = ''): Promise<void> {
  const mode = APP_MODE_PAGES.includes(path) ? 'app' : 'whatsapp';
  await setSetting('teacher_student_chat_mode', mode);
  for (const [key, pages] of SWITCHES) await setSetting(key, pages.includes(path));
}
