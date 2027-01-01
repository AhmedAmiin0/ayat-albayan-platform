import { shortLinkQueries, shortLinkSends } from '@ab/client-core';
import { call } from '@ab/web-kit';

// Managed links (docs/19): reads and writes live in @ab/client-core, bound here to the web client.

export { SHORT_LINKS_KEY } from '@ab/client-core';

const client = call;

export const { listQuery, detailQuery, peopleQuery, rulesQuery } = shortLinkQueries(client);

export const linkSends = shortLinkSends(client);
