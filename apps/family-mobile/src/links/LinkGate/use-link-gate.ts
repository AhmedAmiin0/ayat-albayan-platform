import { useRootGate } from '@ab/mobile-kit';

export function useLinkGate() {
  const gate = useRootGate();
  return { booting: gate === 'booting', signedOut: gate === 'out' };
}
