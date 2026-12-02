import type { FakeGoogle } from '@/modules/platform/google-sync/http/google-client.fake';

export function fileNamed(google: FakeGoogle, name: string) {
  const file = [...google.files.values()].find((f) => f.name === name);
  if (!file) throw new Error(`no file ${name}`);
  return file;
}

export const fileById = (google: FakeGoogle, id: string | null | undefined) =>
  google.files.get(id ?? '');

export const sheetRows = (google: FakeGoogle, id: string) => google.sheets.get(id) ?? [];
