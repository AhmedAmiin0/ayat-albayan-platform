import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { useState } from 'react';
import { AppText, Button } from '@ab/mobile-kit';
import { pressTab } from '@/test/nav/press-tab';
import { openTabApp, tabApp, TabsLayout } from '@/test/nav/tab-app';
import { usePageHeld } from './use-page-held';

/** Something is being sent from the start; a press on «answer» ends it. */
function SendingPage() {
  const [sending, setSending] = useState(true);
  usePageHeld(sending);
  return (
    <>
      <AppText>{sending ? 'sending' : 'answered'}</AppText>
      <Button label="answer" onPress={() => setSending(false)} />
    </>
  );
}

const PAGE = '/students/s1';
const open = () => openTabApp(tabApp(TabsLayout, SendingPage), PAGE);
/** `hidden`: the answer comes while another tab is open. */
const answer = (hidden = false) =>
  fireEvent.press(screen.getByRole('button', { name: 'answer', includeHiddenElements: hidden }));

/** The page as the native stack holds it: the last screen of the open tab. */
const nativePage = () => {
  const [page] = screen.container.queryAll(({ type }) => type === 'RNSScreen').slice(-1);
  if (!page) throw new Error('no native screen');
  return page;
};
/** What iPhone tells the app of a swipe: that it took the page away, or that it refused to. */
const swiped = (end: 'dismissed' | 'nativeDismissCancelled') =>
  fireEvent(nativePage(), end, { nativeEvent: { dismissCount: 1 } });

test('a press on the open tab stays until the answer came, then it goes to the list', async () => {
  const path = await open();
  await pressTab('students');
  expect(path()).toBe(PAGE);
  await answer();
  await pressTab('students');
  expect(path()).toBe('/students');
});

test('the swipe back on iPhone is refused until the answer came', async () => {
  const path = await open();
  expect(nativePage()).toHaveProp('preventNativeDismiss', true);
  await swiped('nativeDismissCancelled');
  expect(path()).toBe(PAGE);
  await answer();
  expect(nativePage()).not.toHaveProp('preventNativeDismiss', true);
  await swiped('dismissed');
  expect(path()).toBe('/students');
});

test('another tab stays free, and the page is still there with what it sent', async () => {
  const path = await open();
  await pressTab('more');
  expect(path()).toBe('/more');
  await answer(true);
  await pressTab('students');
  expect(path()).toBe(PAGE);
  expect(screen.getByText('answered')).toBeTruthy();
});

test('under another page it holds nothing: the open tab goes to the list', async () => {
  const path = await open();
  await act(async () => router.push('/students/s2'));
  await answer();
  await pressTab('students');
  expect(path()).toBe('/students');
});
