import type { GoogleDriveInput, GoogleStatusView } from '@ab/catalog';

const alreadyConfirmed = (status: GoogleStatusView, rootId: string): boolean =>
  status.drive.confirmed_at !== null && status.drive.root_folder_id === rootId;

const foundSheet = (status: GoogleStatusView): string | null =>
  status.discovery?.summary_sheet?.id ?? null;

/** The confirm body while the found root differs from the confirmed one, else null. */
export function driveToConfirm(status: GoogleStatusView): GoogleDriveInput | null {
  const root = status.discovery?.root_folder;
  if (!root || alreadyConfirmed(status, root.id)) return null;
  return {
    root_folder_id: root.id,
    summary_sheet_id: foundSheet(status),
  };
}
