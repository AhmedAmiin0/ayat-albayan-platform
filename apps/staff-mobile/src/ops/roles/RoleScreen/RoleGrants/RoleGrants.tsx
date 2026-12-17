import { View } from 'react-native';
import { LazyList, Note } from '@ab/mobile-kit';
import { PermissionRow } from './PermissionRow';
import { RoleActions } from './RoleActions';
import { RoleReset } from './RoleReset';
import type { RoleGrantsProps } from './RoleGrants.types';
import { useRoleGrants } from './use-role-grants';

/** Every area and grant of the catalogue, virtualised, over a bar that keeps Save in reach. */
export function RoleGrants(props: RoleGrantsProps) {
  const v = useRoleGrants(props);
  return (
    <View style={{ flex: 1 }}>
      <LazyList
        data={v.rows}
        extraData={v.grants}
        keyExtractor={(row) => row.id}
        tabBar={v.locked}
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
        ListFooterComponent={v.locked ? null : <RoleReset {...v.reset} />}
      />
      {v.locked ? null : <RoleActions {...v.actions} />}
    </View>
  );
}
