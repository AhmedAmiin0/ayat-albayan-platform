import { ScrollView } from 'react-native';
import { space, type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import type { SheetBodyProps } from './SheetBody.types';

/** What a sheet shows on either platform: the optional heading, then its rows. */
export function SheetBody({ title, titleRef, scroll, testID, children }: SheetBodyProps) {
  const { color } = useTheme();
  return (
    <>
      {title ? (
        <AppText
          ref={titleRef}
          accessibilityRole="header"
          style={{ fontFamily: type.ui[700], fontSize: type.size.lg, color: color.ink }}
        >
          {title}
        </AppText>
      ) : null}
      {scroll ? (
        <ScrollView
          testID={`${testID}-scroll`}
          style={{ flexGrow: 0 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: space[3] }}
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </>
  );
}
