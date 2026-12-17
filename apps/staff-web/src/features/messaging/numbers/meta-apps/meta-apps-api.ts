import { metaAppsCalls } from '@ab/client-core';
import { queryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { NUMBERS_QUERY_KEYS } from '@/lib/settings/query-keys';

const metaApps = metaAppsCalls(call);

/** Every saved Meta app; secrets as has_<name> flags only. */
export const metaAppsQuery = queryOptions({
  queryKey: NUMBERS_QUERY_KEYS.metaApps,
  queryFn: metaApps.list,
});

export const createMetaApp = metaApps.create;
export const updateMetaApp = metaApps.update;
/** 409 meta_app_in_use while a number is linked. */
export const deleteMetaApp = metaApps.remove;
export const putMetaAppSecret = metaApps.putSecret;
export const clearMetaAppSecret = metaApps.clearSecret;
export const checkMetaApp = metaApps.check;
