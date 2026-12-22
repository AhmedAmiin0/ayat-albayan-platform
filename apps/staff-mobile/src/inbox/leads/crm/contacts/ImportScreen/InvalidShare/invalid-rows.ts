import { routePath } from '@ab/core';
import { crmContactsImportRoutes } from '@ab/shared';
import { call } from '@ab/mobile-kit';
import { z } from 'zod';

/**
 * The invalid-rows download: the server's CSV (every cell escaped against formulas) as text, so
 * the phone shares it with React Native's own share sheet: no file-system module in the build.
 */
export const invalidRowsCsv = (id: string): Promise<string> =>
  call({ path: routePath(crmContactsImportRoutes.invalid, { id }), schema: z.string() });
