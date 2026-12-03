import { View } from 'react-native';
import { shape, useTheme } from '@ab/mobile-kit';
import type { CardProps } from './Card.types';
import { CardTitle } from './CardTitle';

/** One v2 form block (docs/design/report-form): a raised rounded card, title and content. */
export function Card({ title, aside, optional, tone = 'raised', children }: CardProps) {
  const { color } = useTheme();
  const wash = tone === 'wash';
  return (
    <View
      style={{
        gap: 10,
        padding: 14,
        borderRadius: shape.radius.lg,
        borderWidth: wash ? 0 : 1,
        borderColor: color.rule,
        backgroundColor: wash ? color.lapisWash : color.raised,
      }}
    >
      {title ? <CardTitle title={title} aside={aside} optional={optional} /> : null}
      {children}
    </View>
  );
}
