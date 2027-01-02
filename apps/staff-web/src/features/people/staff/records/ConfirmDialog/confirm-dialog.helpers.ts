import type { ConfirmDialogProps } from './ConfirmDialog.types';

const stay = (): void => undefined;

/** The way out; there is none while the write runs, or its refusal would never be seen. */
export const leaveOf = ({ write, onClose }: ConfirmDialogProps): (() => void) =>
  write.isPending ? stay : onClose;
