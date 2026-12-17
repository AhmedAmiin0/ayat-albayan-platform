import type { MetaAppCheck } from '@ab/shared';
import { useViewerTz } from '@ab/web-kit';
import { checkLines } from './check-result.helpers';

export function useCheckResult(result: MetaAppCheck) {
  return checkLines(result, useViewerTz());
}
