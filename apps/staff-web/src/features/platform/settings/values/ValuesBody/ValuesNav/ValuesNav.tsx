import { GroupNav } from '@/features/platform/settings/values/GroupNav';
import type { ValuesNavProps } from './ValuesNav.types';

export function ValuesNav({ chips, ...nav }: ValuesNavProps) {
  if (chips) {
    return (
      <div className="min-w-0">
        <GroupNav {...nav} />
      </div>
    );
  }
  return (
    <aside className="shell:sticky shell:top-20 shell:self-start">
      <GroupNav {...nav} />
    </aside>
  );
}
