import { useObjectUrl } from '@/features/messaging/inbox/composer/lib/use-object-url';

export function useFileChip(file: File): string | null {
  return useObjectUrl(file);
}
