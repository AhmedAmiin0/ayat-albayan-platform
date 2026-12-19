import type { CallPalette } from '@ab/catalog';
import { shape, space, type } from '@ab/catalog';

/** The title, subtitle and chip, centred on the board's colours. */
export function callerStyles(c: CallPalette) {
  return {
    block: { alignItems: 'center', gap: space[2], alignSelf: 'stretch' },
    title: {
      textAlign: 'center',
      color: c.title,
      fontFamily: type.display,
      fontSize: type.size.h2,
      lineHeight: type.lineHeight(type.size.h2, true),
    },
    subtitle: {
      textAlign: 'center',
      color: c.body,
      fontFamily: type.ui[400],
      fontSize: type.size.lg,
      lineHeight: type.lineHeight(type.size.lg),
    },
    chip: {
      marginTop: space[1],
      paddingHorizontal: space[3],
      paddingVertical: space[1],
      borderRadius: shape.radius.pill,
      borderWidth: shape.stroke.thin,
      borderColor: c.chipEdge,
      backgroundColor: c.chipFill,
    },
    chipText: {
      textAlign: 'center',
      color: c.chipInk,
      fontFamily: type.ui[600],
      fontSize: type.size.sm,
      lineHeight: type.lineHeight(type.size.sm),
    },
  } as const;
}
