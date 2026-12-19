import type { CallPalette } from '@ab/catalog';
import { callScreenSize, shape, space, type } from '@ab/catalog';

const { knob, slider, sliderPad } = callScreenSize;

/** The slider's track, shine, knob and label on the board's colours. */
export function sliderStyles(c: CallPalette) {
  return {
    track: {
      alignSelf: 'stretch',
      minHeight: slider,
      padding: sliderPad,
      borderRadius: shape.radius.pill,
      borderWidth: shape.stroke.thin,
      borderColor: c.trackEdge,
      backgroundColor: c.track,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space[3],
      overflow: 'hidden',
    },
    shine: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      start: 0,
      width: knob,
      backgroundColor: c.shine,
    },
    knob: {
      width: knob,
      height: knob,
      borderRadius: shape.radius.pill,
      backgroundColor: c.knob,
      boxShadow: `0 0 0 ${sliderPad}px ${c.knobHalo}`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      flex: 1,
      color: c.slideInk,
      fontFamily: type.ui[700],
      fontSize: type.size.lg,
      lineHeight: type.lineHeight(type.size.lg),
    },
  } as const;
}
