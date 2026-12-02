import type {
  SalesSubscribeStepProps,
  SubscribeStep,
} from '@/features/sales/sales-money/subscribe/SalesSubscribeStep/SalesSubscribeStep.types';

export interface SubscribeFieldsProps extends Pick<
  SalesSubscribeStepProps,
  'students' | 'onSaved'
> {
  step: SubscribeStep;
}
