import { describe, expect, it } from 'vitest';
import { isOtherFolder } from '@/modules/platform/google-sync/writers/sheets/summary-folder';

const link = (id: string) => `=HYPERLINK("https://drive.google.com/drive/folders/${id}", "x")`;

describe('isOtherFolder', () => {
  it('is false for the student own folder', () => {
    expect(isOtherFolder(link('folder-aaaaaaaa'), 'folder-aaaaaaaa')).toBe(false);
  });

  it('is true when the row links another folder', () => {
    expect(isOtherFolder(link('folder-bbbbbbbb'), 'folder-aaaaaaaa')).toBe(true);
  });

  it('is false when the cell holds no folder link', () => {
    expect(isOtherFolder('plain text', 'folder-aaaaaaaa')).toBe(false);
    expect(isOtherFolder(undefined, 'folder-aaaaaaaa')).toBe(false);
  });
});
