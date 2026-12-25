import { httpsUrl } from '@ab/catalog';
import { z } from 'zod';

const plainUrl = httpsUrl.regex(/^[^\\|@#\s]+$/, 'one address, without a user or a fragment');

/** Compared letter by letter with a token's `iss`. */
const issuerUrl = plainUrl.regex(/^[^?]*[^/?]$/, 'an issuer without a query or closing slash');

const parts = (raw: string, separator: string): string[] =>
  raw.split(separator).map((part) => part.trim());

const entryOf = (raw: string): { issuer: string; keysUrl: string } => {
  const [issuer = '', ...rest] = parts(raw, '|');
  const keysUrl = rest.length > 0 ? rest.join('|') : `${issuer}/.well-known/jwks.json`;
  return { issuer, keysUrl };
};

const entrySchema = z.object({ issuer: issuerUrl, keysUrl: plainUrl });

/** A comma list; each entry is `<issuer>` or `<issuer>|<address of its key list>`. */
export const issuerList = z
  .string()
  .transform((raw) => parts(raw, ',').map(entryOf))
  .pipe(z.array(entrySchema));
