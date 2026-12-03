import { Button, t } from '@ab/web-kit';
import type { SwitchButtonProps } from './SwitchButton.types';

export function SwitchButton({ enabled, pending, onAsk }: SwitchButtonProps) {
  return enabled ? (
    <Button size="sm" variant="danger-quiet" disabled={pending} onClick={() => onAsk('off')}>
      {t.templates.settings.disable}
    </Button>
  ) : (
    <Button size="sm" variant="secondary" onClick={() => onAsk('on')}>
      {t.templates.settings.enableTitle}
    </Button>
  );
}
