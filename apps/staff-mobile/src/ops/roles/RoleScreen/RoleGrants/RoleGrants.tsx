import { LazyList, Note } from '@ab/mobile-kit';
import { PermissionRow } from './PermissionRow';
import { RoleActions } from './RoleActions';
import type { RoleGrantsProps } from './RoleGrants.types';
import { useRoleGrants } from './use-role-grants';

/** Every area and grant of the catalogue, virtualised; Save and «restore defaults» close it. */
export function RoleGrants(props: RoleGrantsProps) {
  const v = useRoleGrants(props);
  return (
    <LazyList
      data={v.rows}
      extraData={v.grants}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) => (
        <PermissionRow
          item={item}
          grants={v.grants}
          locked={v.locked}
          onToggle={v.toggle}
          onToggleArea={v.toggleArea}
        />
      )}
      ListHeaderComponent={v.hint ? <Note>{v.hint}</Note> : null}
      ListFooterComponent={v.locked ? null : <RoleActions {...v.actions} />}
    />
  );
}
