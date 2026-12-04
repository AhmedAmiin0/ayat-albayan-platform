import { useState } from 'react';
import { contactReady } from '@/booking/trial/lib/draft';
import type { ContactStepProps } from './ContactStep.types';

export function useContactStep({ value, onNext }: ContactStepProps) {
  const [tried, setTried] = useState(false);
  const next = () => {
    setTried(true);
    if (contactReady(value)) onNext();
  };
  return { tried, next };
}
