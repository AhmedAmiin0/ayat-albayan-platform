import type { AskedPackage, MoneySaveOptions } from '@ab/client-core/money-save';

export interface NewPackageOptions<TInput, TAnswer> extends Pick<
  MoneySaveOptions<TInput, TAnswer>,
  'save' | 'effects' | 'onAnswer'
> {
  /** Which form it is: the answers of two forms differ. */
  form: 'package' | 'sales-package';
  studentId: string;
  /** What the form would ask for as it stands; null while it cannot ask. */
  entered: AskedPackage | null;
  /** The student's packages as the screen has them, where it has them. */
  known?: readonly { id: string }[] | undefined;
}
