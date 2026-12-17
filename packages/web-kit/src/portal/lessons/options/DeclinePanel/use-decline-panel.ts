import { useState } from 'react';

export function useDeclinePanel() {
  const [reason, setReason] = useState('');
  return { reason, setReason };
}
