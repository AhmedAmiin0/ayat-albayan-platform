import type { ButtonProps } from '@ab/web-kit';

export interface McpAction {
  kind: string;
  label: string;
  variant: ButtonProps['variant'];
  run: () => void;
}

export interface McpActionsProps {
  actions: readonly McpAction[];
  busy: boolean;
  hint: string;
}
