import { publicConfigRoutes } from '@ab/settings';
import type { FetchLike } from '@/common/infra/http/db-fetch';
import { createHttp } from '@/common/infra/http/http';
import { KeepError } from './keep.error';
import { Answer } from './keep.schemas';
import type { KeepRow } from './keep.types';

/** What everyone gets without a login: the defaults in the code show here, and in no row. */
export const OPEN_ANSWER = publicConfigRoutes.get.path;

const ADDRESS = new URL(OPEN_ANSWER, 'http://127.0.0.1:3000').href;

/** The answer of the program this runs beside, in the same container. */
export const openAnswer = (timeoutMs: number, base?: FetchLike): Promise<KeepRow> =>
  createHttp({
    name: 'keep',
    base: () => ADDRESS,
    headers: () => Promise.resolve({}),
    timeoutMs,
    redirect: 'error',
    errorBody: 'omit',
    errors: { default: () => new KeepError(`${OPEN_ANSWER} did not answer`) },
    ...(base && { fetch: base }),
  }).json({ path: '', schema: Answer });
