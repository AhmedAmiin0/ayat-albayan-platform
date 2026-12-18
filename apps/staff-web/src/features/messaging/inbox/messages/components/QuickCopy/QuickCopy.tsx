import { Icon, IconButton, t } from '@ab/web-kit';
import type { QuickCopyProps } from './QuickCopy.types';

/** One tap copies the bubble's text, beside reply; touch screens copy from the bubble's menu. */
export function QuickCopy({ onCopy }: QuickCopyProps) {
  return (
    <IconButton
      label={t.inbox.copy.action}
      title={t.inbox.copy.label}
      onClick={onCopy}
      className="rounded-full pointer-coarse:hidden"
    >
      <Icon name="copy" />
    </IconButton>
  );
}
