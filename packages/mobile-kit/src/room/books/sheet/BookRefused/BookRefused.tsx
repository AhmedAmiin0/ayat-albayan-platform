import { View } from 'react-native';
import { space } from '../../../../theme';
import { Notice } from '../../../../ui';
import type { BookRefusedProps } from './BookRefused.types';
import { useBookRefused } from './use-book-refused';

/** The leader showed the last book again and it was refused: why it left the stage, for a moment. */
export function BookRefused(props: BookRefusedProps) {
  const { message } = useBookRefused(props);
  return (
    <View style={{ paddingHorizontal: space[2], paddingBottom: space[2] }}>
      <Notice message={message} />
    </View>
  );
}
