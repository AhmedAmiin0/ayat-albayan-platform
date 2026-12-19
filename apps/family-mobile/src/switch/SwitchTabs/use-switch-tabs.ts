import { useFullScreenAsk } from '@ab/mobile-kit';
import { usePushTaps } from '@/push';

export function useSwitchTabs() {
  usePushTaps();
  useFullScreenAsk();
  return {};
}
