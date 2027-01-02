import { AppText, Button } from '@ab/mobile-kit';
import { useRunningRoom } from '@ab/mobile-kit/testing';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Alert } from 'react-native';
import { TabStack, tabStackSettings } from '@/core/nav/TabStack';
import TabsLayout from '../../../../app/(tabs)/_layout';
import RootLayout from '../../../../app/_layout';
import * as nativeIntent from '../../../../app/+native-intent';
import JoinLinkRoute from '../../../../app/link/join/[token]';
import ReportLinkRoute from '../../../../app/link/teacher-report/[lessonId]';
import TeacherLayout from '../../../../app/teacher/_layout';

const stub = (label: string) => () => <AppText>{label}</AppText>;

/** The lesson whose report form asks before it is left, as a shared lesson's does (useLaterAsk). */
export const ASKING = '44444444-4444-4444-8444-444444444444';
export const LATER = 'later';
export const STAY = 'write it now';

function ReportStub() {
  const { lessonId } = useLocalSearchParams<{ lessonId?: string }>();
  const navigation = useNavigation();
  usePreventRemove(lessonId === ASKING, ({ data }) =>
    Alert.alert('leave the report?', undefined, [
      { text: LATER, onPress: () => navigation.dispatch(data.action) },
      { text: STAY },
    ]),
  );
  return <AppText>{`report-form ${lessonId ?? ''}`}</AppText>;
}

/** Its button in the room: it turns the room off, or on, as leaving and joining do. */
export const ROOM_SWITCH = 'room switch';

/** Runs from the start and holds the phone's one room, as the real screen does, until left. */
function RoomStub() {
  const { kind, id } = useLocalSearchParams<{ kind?: string; id?: string }>();
  const [running, setRunning] = useState(true);
  useRunningRoom(running);
  return (
    <>
      <AppText>{`room ${kind ?? ''} ${id ?? ''}`}</AppText>
      <Button label={ROOM_SWITCH} onPress={() => setRunning(!running)} />
    </>
  );
}

/** The real root, native intent, link routes and teacher layout; the screens beyond are stubs. */
export const linkApp = {
  '+native-intent': nativeIntent,
  _layout: RootLayout,
  login: stub('login-screen'),
  'link/teacher-report/[lessonId]': ReportLinkRoute,
  'link/join/[token]': JoinLinkRoute,
  'room/[kind]/[id]': RoomStub,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('admin-today'),
  'assistant/_layout': TabStack,
  'assistant/lessons': stub('assistant-lessons'),
  'sales/_layout': TabStack,
  'sales/more': stub('sales-more'),
  'inbox/thread/[id]': stub('chat'),
  'teacher/_layout': TeacherLayout,
  'teacher/today/_layout': { default: TabStack, unstable_settings: tabStackSettings },
  'teacher/today/index': stub('teacher-today'),
  'teacher/today/report/[lessonId]': ReportStub,
};
