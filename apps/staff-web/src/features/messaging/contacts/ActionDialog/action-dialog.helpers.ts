import { t } from '@ab/web-kit';
import type { ActionDialogProps } from './ActionDialog.types';

/** The footer: cancel, then the confirm in the danger look when it removes something. */
export const footerOf = (props: ActionDialogProps) => [
  { key: 'cancel', label: t.common.cancel, variant: 'ghost' as const, onClick: props.onClose },
  {
    key: 'confirm',
    label: props.confirmLabel,
    variant: props.danger === true ? ('danger' as const) : ('primary' as const),
    onClick: props.onConfirm,
    disabled: props.disabled,
  },
];
