import { usePhone } from '@ab/web-kit/components/ui/layout/use-narrow';

export function useHeadActions() {
  const phone = usePhone();
  return { phone };
}
