import type { ButtonProps } from '@ab/web-kit/components/ui/form/Button';

export type NoticeButtonProps = Omit<ButtonProps, 'type' | 'size' | 'className'>;
