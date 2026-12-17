import { BUCKETS } from '@/common/storage/storage.paths';

/** Beside the chat files it is copied to, so the copy never leaves the bucket. */
export const CACHE_BUCKET = BUCKETS.waMedia;

export const CACHE_FOLDER = 'price-lists/cache/';

export const cachePath = (key: string): string => `${CACHE_FOLDER}${key}.pdf`;
