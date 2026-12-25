import { Stack } from 'expo-router';
import { BiometricGate, RootFrame, UpdateBar, useTheme } from '@ab/mobile-kit';
import { ObserveInteractiveMarker } from 'expo-observe';
import { ROOM_SCREEN, ROOM_CHAT_SCREEN, UPRIGHT } from '@ab/mobile-kit/room';
import { screenAnimation } from '@/root/screen-animation';
import type { FamilyStackProps } from './FamilyStack.types';
import { useFamilyStack } from './use-family-stack';

export function FamilyStack({ gate, boot }: FamilyStackProps) {
  const { color } = useTheme();
  const { signedIn, ready } = useFamilyStack({ gate, boot });
  return (
    <RootFrame ready={ready} fontsLoaded={boot.fontsLoaded}>
      <UpdateBar />
      {ready ? <ObserveInteractiveMarker /> : null}
      <BiometricGate signedIn={signedIn}>
        <Stack
          screenOptions={{
            ...UPRIGHT,
            headerShown: false,
            animation: screenAnimation(),
            contentStyle: { backgroundColor: color.margin },
          }}
        >
          <Stack.Protected guard={signedIn}>
            {/* The tabs, then the screens pushed above them (no tab bar: rn-screens#4132). */}
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="child/[id]" />
            <Stack.Screen name="chat/[id]" />
            <Stack.Screen name="report/[id]" />
            <Stack.Screen name="package/[id]" />
            <Stack.Screen name="recordings/[id]" />
            <Stack.Screen name="lesson/[id]" />
            <Stack.Screen name="alerts" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="pick-child" />
            <Stack.Screen name="room/[id]" options={ROOM_SCREEN} />
            <Stack.Screen name="room-chat/[id]" options={ROOM_CHAT_SCREEN} />
            <Stack.Screen name="meeting/[id]" options={ROOM_SCREEN} />
          </Stack.Protected>
          {/* Before the links: the router falls back to the first screen of this list. */}
          <Stack.Protected guard={gate === 'out'}>
            <Stack.Screen name="login" />
          </Stack.Protected>
          {/* App Links (docs/72 Part 6) sign in on their own route, then show their screen. */}
          <Stack.Screen name="link/report/[id]" />
          <Stack.Screen name="link/join/[id]" />
          <Stack.Screen name="link/lesson/[id]" />
        </Stack>
      </BiometricGate>
    </RootFrame>
  );
}
