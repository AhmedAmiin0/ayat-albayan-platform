import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { numbersQuery, parityQuery } from '@/features/messaging/numbers/numbers-api';

export function useNumbersBody() {
  const list = useQuery(numbersQuery);
  const parity = useQuery(parityQuery);
  const [adding, setAdding] = useState(false);
  return {
    list,
    parity,
    adding,
    startAdding: () => setAdding(true),
    stopAdding: () => setAdding(false),
  };
}
