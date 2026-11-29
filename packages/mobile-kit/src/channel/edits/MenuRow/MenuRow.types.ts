import type { ComponentType } from 'react';
import type { ChatIconProps } from '../../../chat-ui/icons/IconLine';

export interface MenuRowProps {
  label: string;
  Icon: ComponentType<ChatIconProps>;
  danger?: boolean;
  onPress: () => void;
}
