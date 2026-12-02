import { describe, expect, it } from 'vitest';
import { FakeGoogle } from '@/modules/platform/google-sync/http/google-client.fake';
import { DRIVE, MIME } from '@/modules/platform/google-sync/google-format';
import { discover } from '@/modules/platform/google-sync/map/discovery';

const NOW = new Date('2026-01-05T10:00:00Z');

function folder(google: FakeGoogle, name: string): string {
  const id = `folder-${google.files.size}`;
  const meta = { id, name, mimeType: MIME.folder, appProperties: {}, trashed: false };
  google.files.set(id, { ...meta, parentId: null });
  return id;
}

function sheet(google: FakeGoogle, parentId: string): string {
  const id = `sheet-${google.files.size}`;
  const meta = { id, name: DRIVE.summarySheet, mimeType: MIME.sheet, appProperties: {} };
  google.files.set(id, { ...meta, parentId, trashed: false });
  google.sheets.set(id, [['header']]);
  return id;
}

describe('discover (docs/24 §3)', () => {
  it('lists every calendar but the primary one, and nothing else when Drive is empty', async () => {
    const google = new FakeGoogle();
    google.calendars.set('cal-1', 'آيات البيان — معلم');
    expect(await discover(google, NOW)).toEqual({
      at: NOW.toISOString(),
      calendars: [{ id: 'cal-1', name: 'آيات البيان — معلم' }],
      root_folder: null,
      summary_sheet: null,
      students: [],
    });
    expect(google.log).not.toContain(expect.stringMatching(/^readValues/));
  });

  it('finds the one root folder and the one summary sheet inside it', async () => {
    const google = new FakeGoogle();
    const root = folder(google, DRIVE.rootFolder);
    const id = sheet(google, root);
    const found = await discover(google, NOW);
    expect(found.root_folder).toEqual({ id: root, name: DRIVE.rootFolder });
    expect(found.summary_sheet).toEqual({ id, name: DRIVE.summarySheet });
    expect(google.log).toContain(`readValues ${id}/A2:H`);
  });

  it('uses no root folder when two share its name, and reads no sheet', async () => {
    const google = new FakeGoogle();
    folder(google, DRIVE.rootFolder);
    folder(google, DRIVE.rootFolder);
    const found = await discover(google, NOW);
    expect(found.root_folder).toBeNull();
    expect(found.summary_sheet).toBeNull();
  });

  it('uses no summary sheet when two share its name', async () => {
    const google = new FakeGoogle();
    const root = folder(google, DRIVE.rootFolder);
    sheet(google, root);
    sheet(google, root);
    const found = await discover(google, NOW);
    expect(found.root_folder).not.toBeNull();
    expect(found.summary_sheet).toBeNull();
    expect(found.students).toEqual([]);
  });
});
