import type { CustomDialogsProps } from './CustomDialogs.types';
import { CustomDeleteDialog } from './CustomDeleteDialog';
import { CustomEditDialog } from './CustomEditDialog';
import { CustomPublicDialog } from './CustomPublicDialog';

/** Making a value public asks first, since visitors see it before sign-in. */
export function CustomDialogs({ custom }: CustomDialogsProps) {
  return (
    <>
      <CustomEditDialog custom={custom} />
      <CustomPublicDialog custom={custom} />
      <CustomDeleteDialog custom={custom} />
    </>
  );
}
