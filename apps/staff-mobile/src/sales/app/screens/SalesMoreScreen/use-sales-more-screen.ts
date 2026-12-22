import { usePublicConfig, type Can } from '@ab/mobile-kit';
import { contactsRowShown } from '@/more';

export function useSalesMoreScreen(can: Can) {
  return { contacts: contactsRowShown(usePublicConfig(), can) };
}
