import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['books_max_mb', 'books_max_pages'] as const satisfies readonly SettingKey[];
export type BooksSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** The library's limits (docs/74): the largest PDF and the most pages a book may have. */
@Injectable()
export class BooksSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<BooksSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
