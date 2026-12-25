import { type PackageSave, type SavedPackage, usePackageSave } from '@ab/client-core';
import { requestId } from '@/core/lib/http/request-id';
import type { NewPackageOptions } from './package-save.types';

/**
 * One id for each student and pricing until the API has answered. A retry, or a save that changes
 * only the rest, gets the package already made; another student or another price is a package of
 * its own.
 */
export function useNewPackage<TInput, TAnswer extends SavedPackage>(
  options: NewPackageOptions<TInput, TAnswer>,
): PackageSave<TInput, TAnswer> {
  const { form, studentId, pricing, known = [], ...rest } = options;
  return usePackageSave<TInput, TAnswer>({
    ...rest,
    target: `${form} ${studentId}`,
    standing: known.map(({ id }) => id).join(' '),
    item: JSON.stringify(pricing),
    makeId: requestId,
  });
}
