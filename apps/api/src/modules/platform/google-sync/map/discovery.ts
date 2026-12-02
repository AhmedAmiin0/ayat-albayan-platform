import type { GoogleDiscoveryView, GoogleFound } from '@ab/catalog';
import { z } from 'zod';
import type { GoogleClient, Rows } from '@/modules/platform/google-sync/google-client.port';
import { DRIVE, MIME } from '@/modules/platform/google-sync/google-format';
import type { SummaryLink } from './suggest';
import { summaryLinks } from '@/modules/platform/google-sync/writers/sheets/summary-row';

/** google_account.discovery: the view plus the summary sheet's student links (for suggestions). */
type StoredDiscovery = GoogleDiscoveryView & { students: SummaryLink[] };

const found = z.object({ id: z.string(), name: z.string() });
const stored = z.object({
  at: z.string(),
  calendars: z.array(found),
  root_folder: found.nullable(),
  summary_sheet: found.nullable(),
  students: z
    .array(z.object({ name: z.string(), folderId: z.string(), sheetId: z.string().nullable() }))
    .default([]),
});

export function readDiscovery(raw: unknown): StoredDiscovery | null {
  const r = stored.safeParse(raw);
  return r.success ? r.data : null;
}

type Found = GoogleFound | null;

/** Only a single match is trusted: two files with one name leave the admin to choose. */
function onlyOne(files: readonly GoogleFound[]): Found {
  const [first] = files;
  return files.length === 1 && first ? { id: first.id, name: first.name } : null;
}

async function calendarsOf(google: GoogleClient): Promise<GoogleFound[]> {
  const all = await google.listCalendars();
  return all.filter((c) => c.id !== 'primary').map((c) => ({ id: c.id, name: c.summary }));
}

async function rootOf(google: GoogleClient): Promise<Found> {
  return onlyOne(await google.findFiles({ name: DRIVE.rootFolder, mimeType: MIME.folder }));
}

async function sheetOf(google: GoogleClient, root: Found): Promise<Found> {
  if (!root) return null;
  const q = { name: DRIVE.summarySheet, parentId: root.id, mimeType: MIME.sheet };
  return onlyOne(await google.findFiles(q));
}

async function rowsOf(google: GoogleClient, sheet: Found): Promise<Rows> {
  if (!sheet) return [];
  return google.readValues({ spreadsheetId: sheet.id, range: 'A2:H', render: 'FORMULA' });
}

/** docs/24 §3: read-only calls; nothing found is used until an admin confirms it. */
export async function discover(google: GoogleClient, now = new Date()): Promise<StoredDiscovery> {
  const calendars = await calendarsOf(google);
  const root = await rootOf(google);
  const sheet = await sheetOf(google, root);
  const rows = await rowsOf(google, sheet);
  return {
    at: now.toISOString(),
    calendars,
    root_folder: root,
    summary_sheet: sheet,
    students: summaryLinks(rows),
  };
}
