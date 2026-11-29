import { useState } from 'react';

export function usePackageActions() {
  const [cancelling, setCancelling] = useState(false);
  return {
    cancelling,
    ask: () => setCancelling(true),
    stop: () => setCancelling(false),
  };
}
