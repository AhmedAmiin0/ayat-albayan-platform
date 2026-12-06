import type { PayMethod } from './pay-method.schemas';

export interface MethodSelectProps {
  value: PayMethod;
  onChange: (method: PayMethod) => void;
}
