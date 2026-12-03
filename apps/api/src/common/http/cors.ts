import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

/**
 * WEB_ORIGIN's comma-separated origins. credentials: the report page's HttpOnly cookie.
 * Date is exposed because the web apps take «now» from it (docs/57 R16), and a cross-origin
 * read sees only the safelisted headers.
 */
export function corsOptions(webOrigin: string): CorsOptions {
  const origin = webOrigin.split(',').map((o) => o.trim());
  return { origin, credentials: true, exposedHeaders: ['Date'] };
}
