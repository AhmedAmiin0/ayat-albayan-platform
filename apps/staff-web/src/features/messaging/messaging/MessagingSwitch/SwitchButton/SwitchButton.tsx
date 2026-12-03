import { Button, t } from '@ab/web-kit';
import type { SwitchButtonProps } from './SwitchButton.types';

const s = t.templates.settings;

export function SwitchButton({ enabled, pending, onAsk }: SwitchButtonProps) {
  return enabled ? (
    <Button size="sm" variant="danger-quiet" disabled={pending} onClick={() => onAsk('off')}>
      {s.disable}
    </Button>
  ) : (
    <Button size="sm" variant="secondary" onClick={() => onAsk('on')}>
      {s.enableTitle}
    </Button>
  );
}
