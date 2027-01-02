import { Button, Icon, t } from '@ab/web-kit';
import type { PayButtonProps } from './PayButton.types';

export function PayButton({ chosen, disabled, onPay }: PayButtonProps) {
  return (
    <Button disabled={disabled} onClick={onPay}>
      <Icon name="wallet" />
      {chosen > 0 ? t.earnings.payChosen.replace('{count}', String(chosen)) : t.earnings.pay}
    </Button>
  );
}
