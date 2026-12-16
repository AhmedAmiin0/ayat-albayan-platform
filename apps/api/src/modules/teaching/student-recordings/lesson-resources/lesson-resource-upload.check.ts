import { baseMime, LESSON_RESOURCE_RULES, type LessonResourceCreate } from '@ab/shared';
import { extFor } from '@/common/storage/storage.paths';
import type { StoredObject } from './lesson-resources.types';

type StoredCreate = Exclude<LessonResourceCreate, { kind: 'link' }>;
type Check = (file: StoredCreate, stored: NonNullable<StoredObject>) => boolean;

/**
 * The object behind a file or voice note must be the file the body claims: the same type and
 * size as uploaded, within that type's cap, under the extension its slot was signed with. The
 * signed upload only caps the bucket-wide size, so a PDF slot could otherwise carry a 20 MB
 * picture or a renamed type.
 */
const CHECKS: readonly Check[] = [
  (file, stored) => baseMime(stored.contentType) === file.mime,
  (file, stored) => stored.size === file.size,
  (file, stored) => stored.size <= LESSON_RESOURCE_RULES[file.mime].maxBytes,
  (file) => file.path.endsWith(`.${extFor(file.mime)}`),
];

/** Is the stored object the file the body describes? */
export const matchesResourceUpload = (file: StoredCreate, stored: StoredObject): boolean =>
  stored !== null && CHECKS.every((check) => check(file, stored));
