import { currentServerNow } from '@ab/client-core';
import type { ChannelMessageView, ChannelPage } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { freshQueryClient, renderWithQuery } from '../../../testing/query';
import { ChannelThread } from '../../ChannelThread';
import { channelMessage, channelPage } from '../../testing/channel-fixtures';

export const inText = (s: string) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
export const ago = (min: number) =>
  new Date(currentServerNow().getTime() - min * 60_000).toISOString();
export const msg = (over: Partial<ChannelMessageView>): ChannelMessageView =>
  channelMessage({
    ...{ body: 'الحلقة غدًا', sender_role: 'teacher', sender_name: 'أبرار' },
    ...{ mine: true, created_at: ago(5) },
    ...over,
  });
export const page = (messages: ChannelMessageView[], readOnly = false): ChannelPage =>
  channelPage({ messages, read_only: readOnly });
export const thread = (audience: 'teacher' | 'admin' | 'sales') =>
  renderWithQuery(<ChannelThread refs={{ audience, studentId: 's1' }} />, freshQueryClient());

/** Long-presses `m` in `audience`'s thread (read-only for the admin) and returns its menu. */
export const holder =
  (api: MockCall) => async (audience: 'teacher' | 'admin' | 'sales', m: ChannelMessageView) => {
    api.onRead(() => page([m], audience === 'admin'));
    await thread(audience);
    await fireEvent(await screen.findByTestId(`channel-bubble-${m.id}`), 'longPress');
    return within(screen.getByTestId('channel-message-menu'));
  };
