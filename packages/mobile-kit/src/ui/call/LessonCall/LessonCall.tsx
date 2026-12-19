import { space, type } from '@ab/catalog';
import { View } from 'react-native';
import { AppText } from '../../primitives/AppText';
import { CallBackdrop } from './CallBackdrop';
import { CallerInfo } from './CallerInfo';
import { CallHeader } from './CallHeader';
import { DeclinePill } from './DeclinePill';
import { JoinSlider } from './JoinSlider';
import type { LessonCallProps } from './LessonCall.types';
import { MihrabFrame } from './MihrabFrame';
import { useLessonCall } from './use-lesson-call';

/**
 * The lesson call over the lock screen (docs/79 §4, style C): the mihrab framing the caller's
 * letter, the slide-to-join pill and a small decline pill. It renders from its props alone (the
 * activity has no app providers); the direction comes from `locale`, never the app-wide RTL flag.
 */
export function LessonCall(props: LessonCallProps) {
  const v = useLessonCall(props);
  return (
    <View
      testID="lesson-call"
      style={{
        flex: 1,
        direction: v.dir,
        backgroundColor: v.c.ground,
        paddingTop: space[7],
        paddingHorizontal: space[5],
        paddingBottom: space[6],
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      <CallBackdrop c={v.c} still={v.still} />
      <CallHeader c={v.c} still={v.still} academy={v.words.academy} live={v.words.live} />
      <MihrabFrame c={v.c} still={v.still} letter={v.letter} avatarLabel={v.avatarLabel} />
      <CallerInfo c={v.c} name={v.name} subtitle={v.subtitle} chip={v.chip} />
      <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: space[4] }}>
        <JoinSlider c={v.c} still={v.still} dir={v.dir} words={v.words} onAnswer={props.onAnswer} />
        <DeclinePill
          c={v.c}
          word={v.words.decline}
          label={v.words.declineLabel}
          onDecline={props.onDecline}
        />
        <AppText
          style={{
            color: v.c.muted,
            fontFamily: type.ui[400],
            fontSize: type.size.xs,
            lineHeight: type.lineHeight(type.size.xs),
            textAlign: 'center',
          }}
        >
          {v.footnote}
        </AppText>
      </View>
    </View>
  );
}
