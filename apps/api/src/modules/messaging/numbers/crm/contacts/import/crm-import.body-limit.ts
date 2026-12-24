import { CRM_IMPORT_MAX_BYTES, crmContactsImportRoutes } from '@ab/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';

/** The 5 MB file as base64 (4 bytes for 3) and its JSON around it. */
const IMPORT_BODY_LIMIT = Math.ceil(CRM_IMPORT_MAX_BYTES / 3) * 4 + 64 * 1024;

/**
 * Fastify refuses a body over 1 MiB by default; only the import's upload route takes more. Call
 * before the app's routes are registered (before init or listen).
 */
export function registerImportBodyLimit(app: NestFastifyApplication): void {
  const { method, path } = crmContactsImportRoutes.upload;
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onRoute', (route) => {
      if (route.url === path && route.method === method) route.bodyLimit = IMPORT_BODY_LIMIT;
    });
}
