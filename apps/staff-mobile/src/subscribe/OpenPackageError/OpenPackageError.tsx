import { openPackageConflict } from '@ab/client-core';
import { View } from 'react-native';
import { t, Button, ErrorLine, space } from '@ab/mobile-kit';
import type { OpenPackageErrorProps } from './OpenPackageError.types';

/** A save's failure; an identical open package (409) also offers to open it (docs/65 DATA-5). */
export function OpenPackageError({ error, text, onOpen }: OpenPackageErrorProps) {
  const id = openPackageConflict(error);
  if (id === null) return <ErrorLine message={text} />;
  return (
    <View style={{ gap: space[2] }}>
      <ErrorLine message={t.openPackage.duplicate} />
      <Button variant="secondary" label={t.openPackage.open} onPress={() => onOpen(id)} />
    </View>
  );
}
