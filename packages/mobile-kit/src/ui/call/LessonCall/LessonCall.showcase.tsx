import { callScreen, callScreenSize, space } from '@ab/catalog';
import ar from '@ab/shared/i18n/ar.json';
import { View } from 'react-native';
import { JoinSlider } from './JoinSlider';
import type { LessonCallProps } from './LessonCall.types';
import { LessonCall } from './LessonCall';
import { MihrabFrame } from './MihrabFrame';

/**
 * The call screen on both boards (dark C1, light C2), in Arabic (RTL) and English (LTR), for both
 * directions (teacher → student, student → teacher) and a long name that wraps. The last row is
 * Reduce Motion: the arch, lantern, rosette and slider at rest, as the screen shows them with
 * every loop off. Targets: the knob is 64 pt, the slider 76 pt, decline at least 44 pt; the
 * slider is one button named by its hint with the action «activate», decline a button named for
 * what it ends.
 */
const CASES: (Pick<LessonCallProps, 'scheme' | 'locale' | 'direction' | 'callerName'> & {
  id: string;
  lessonLabel: string;
})[] = [
  {
    id: 'dark-ar',
    scheme: 'dark',
    locale: 'ar',
    direction: 'to_student',
    callerName: 'أ. محمد',
    lessonLabel: 'حفظ جديد',
  },
  {
    id: 'light-ar',
    scheme: 'light',
    locale: 'ar',
    direction: 'to_teacher',
    callerName: 'مريم',
    lessonLabel: 'مراجعة',
  },
  {
    id: 'dark-en',
    scheme: 'dark',
    locale: 'en',
    direction: 'to_teacher',
    callerName: 'Yusuf',
    lessonLabel: 'Tajweed',
  },
  {
    id: 'light-en',
    scheme: 'light',
    locale: 'en',
    direction: 'to_student',
    callerName: 'Abdur-Rahman ibn Muhammad Al-Abdullatif',
    lessonLabel: 'New memorization',
  },
  {
    id: 'dark-ar-long',
    scheme: 'dark',
    locale: 'ar',
    direction: 'to_student',
    callerName: 'عبد الرحمن بن محمد بن عبد الله آل عبد اللطيف',
    lessonLabel: 'تجويد',
  },
];

const noop = () => undefined;
const { preview } = callScreenSize;

export function LessonCallShowcase() {
  return (
    <View style={{ gap: space[6], padding: space[6] }}>
      {CASES.map(({ id, ...call }) => (
        <View
          key={id}
          testID={`showcase-${id}`}
          style={{ width: preview.width, height: preview.height }}
        >
          <LessonCall
            {...call}
            startsAt="2026-12-18T16:00:00Z"
            ringSeconds={30}
            timeZone="Asia/Riyadh"
            onAnswer={noop}
            onDecline={noop}
          />
        </View>
      ))}
      {(['dark', 'light'] as const).map((scheme) => (
        <View
          key={scheme}
          testID={`showcase-still-${scheme}`}
          style={{
            direction: 'rtl',
            alignItems: 'center',
            gap: space[5],
            padding: space[5],
            backgroundColor: callScreen[scheme].ground,
          }}
        >
          <MihrabFrame
            c={callScreen[scheme]}
            still
            letter="م"
            avatarLabel={ar.lessonCall.avatarLabel}
          />
          <JoinSlider
            c={callScreen[scheme]}
            still
            dir="rtl"
            words={ar.lessonCall}
            onAnswer={noop}
          />
        </View>
      ))}
    </View>
  );
}
