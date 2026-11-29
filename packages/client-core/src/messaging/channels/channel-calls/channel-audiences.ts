import type { Call } from '../../../core/http';
import type { ChannelAudience } from '../channels';
import type { ChannelCalls, ChannelWriteCalls } from './channel-calls.types';
import type { ChannelWriter } from './channel-writer.schemas';
import { monitorChannelCalls } from './monitor-channel-api';
import { portalChannelCalls, portalChannelWrites } from './portal-channel-api';
import { salesChannelCalls, salesChannelWrites } from './sales-channel-api';
import { teacherChannelCalls, teacherChannelWrites } from './teacher-channel-api';

/** Each audience's own route table; the shared chat screens pick theirs by audience. */
export const channelCallsByAudience = (
  call: Call,
): Readonly<Record<ChannelAudience, ChannelCalls>> => ({
  teacher: teacherChannelCalls(call),
  portal: portalChannelCalls(call),
  admin: monitorChannelCalls(call),
  sales: salesChannelCalls(call),
});

/** Each writer's own write routes, picked with channelWriterOf. */
export const channelWritesByAudience = (
  call: Call,
): Readonly<Record<ChannelWriter, ChannelWriteCalls>> => ({
  teacher: teacherChannelWrites(call),
  portal: portalChannelWrites(call),
  sales: salesChannelWrites(call),
});
