import { AreaRow } from './AreaRow';
import { GrantRow } from './GrantRow';
import type { PermissionRowProps } from './PermissionRow.types';

export function PermissionRow({ item, ...rest }: PermissionRowProps) {
  return item.kind === 'area' ? (
    <AreaRow area={item.area} keys={item.keys} {...rest} />
  ) : (
    <GrantRow grant={item.key} {...rest} />
  );
}
