import { useQuery } from '@tanstack/react-query';
import { hrSettings, partsOnText } from '@/features/people/staff';

export function useHrHubState(): string | null {
  const view = useQuery(hrSettings);
  return view.isSuccess ? partsOnText(view.data.parts) : null;
}
