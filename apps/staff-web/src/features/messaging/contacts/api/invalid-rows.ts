import { routePath } from '@ab/core';
import { crmContactsImportRoutes } from '@ab/shared';
import { apiBlob } from '@ab/web-kit';
import { saveBlob } from '@/features/reporting/exports';

const NAME = /filename="([^"]+)"/;

/** The invalid rows' CSV comes through the shared client, so it carries the session's token. */
export async function downloadInvalidRows(id: string): Promise<void> {
  const { blob, headers } = await apiBlob(routePath(crmContactsImportRoutes.invalid, { id }));
  const name = NAME.exec(headers.get('Content-Disposition') ?? '')?.[1] ?? 'invalid-rows.csv';
  saveBlob(blob, name);
}
