import {
  type AskedPackage,
  type PackageSave,
  type SavedPackage,
  usePackageSave,
} from '@ab/client-core';
import { requestId } from '@/core/lib/http/request-id';
import { usePicked } from './use-picked';
import type { NewPackageOptions } from './package-save.types';

/**
 * One id for each student until the API has answered, whatever is changed on the form: the lost
 * package comes back as `saved` when it is what was asked for, else as `earlier`. A form opened
 * when the `known` packages show it makes its own.
 */
export function useNewPackage<TInput extends AskedPackage, TAnswer extends SavedPackage>(
  options: NewPackageOptions<TInput, TAnswer>,
): PackageSave<TInput, TAnswer> {
  const { form, studentId, known = [], entered, ...rest } = options;
  return usePackageSave<TInput, TAnswer>({
    ...rest,
    entered: usePicked(entered),
    target: `${form} ${studentId}`,
    standing: known.map(({ id }) => id).join(' '),
    makeId: requestId,
  });
}
