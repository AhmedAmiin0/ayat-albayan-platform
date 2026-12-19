import { callScreenSize } from '@ab/catalog';
import { Animated, Pressable, View } from 'react-native';
import { AppText } from '../../../primitives/AppText';
import { PhoneIcon } from '../../call-icons';
import { ChevronsIcon } from '../lesson-call-icons';
import type { JoinSliderProps } from './JoinSlider.types';
import { useJoinSlider } from './use-join-slider';

/**
 * Slide to join: a pill whose knob slides toward the inline end to answer. A tap on the knob
 * and the accessibility action «activate» answer too, so no one needs the drag.
 */
export function JoinSlider({ c, still, dir, words, onAnswer }: JoinSliderProps) {
  const v = useJoinSlider({ c, still, dir, words, onAnswer });
  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={words.slideHint}
      accessibilityActions={v.actions}
      onAccessibilityAction={v.onAction}
      onLayout={v.onLayout}
      style={v.s.track}
    >
      <Animated.View
        testID="join-shine"
        style={[v.s.shine, { opacity: v.shineOpacity, transform: [{ translateX: v.shineX }] }]}
      />
      <Animated.View
        testID="join-knob"
        {...v.pan.panHandlers}
        style={{ transform: [{ translateX: v.knobX }] }}
      >
        <Pressable testID="join-knob-press" accessible={false} onPress={onAnswer} style={v.s.knob}>
          <PhoneIcon color={c.knobIcon} size={callScreenSize.handset} />
        </Pressable>
      </Animated.View>
      <AppText style={v.s.label}>{words.slide}</AppText>
      <ChevronsIcon color={c.chevron} flip={v.flip} />
    </View>
  );
}
