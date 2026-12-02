import type {
  GoogleDiscoveryView,
  GoogleDriveInput,
  GoogleFound,
  GoogleSyncSettings,
} from '@ab/catalog';

type Discovered = Pick<GoogleDiscoveryView, 'root_folder' | 'summary_sheet'> | null;

const isLive = (s: GoogleSyncSettings): boolean => s.enabled && s.mode === 'live';

/** Going live re-queues the items the dry run held back. */
export const wentLive = (before: GoogleSyncSettings, after: GoogleSyncSettings): boolean =>
  isLive(after) && !isLive(before);

/** Turning on, or a new window while on, queues the window again. */
export const windowOpened = (before: GoogleSyncSettings, after: GoogleSyncSettings): boolean =>
  after.enabled && (!before.enabled || after.window_days !== before.window_days);

const sheetFound = (d: Discovered, sheetId: string | null): boolean =>
  sheetId === null || d?.summary_sheet?.id === sheetId;

/** The root folder to confirm: only one discovery found, with a summary sheet it found too. */
export function confirmedRoot(d: Discovered, values: GoogleDriveInput): GoogleFound | null {
  const root = d?.root_folder;
  return root?.id === values.root_folder_id && sheetFound(d, values.summary_sheet_id) ? root : null;
}
