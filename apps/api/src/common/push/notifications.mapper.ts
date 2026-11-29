import { notificationItemSchema, type NotificationItem } from '@ab/shared';
import type { Tables } from '@ab/db';
import { z } from 'zod';
import { asResponse } from '@/common/http/returns';

const stringFields = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((fields) =>
    Object.fromEntries(
      Object.entries(fields).flatMap(([k, v]) => {
        const text = z.string().safeParse(v);
        return text.success ? [[k, text.data] as const] : [];
      }),
    ),
  );

type Row = Pick<
  Tables<'push_notifications'>,
  'id' | 'kind' | 'title' | 'body' | 'data' | 'created_at' | 'read_at'
>;

/** push_notifications.data is jsonb: only its string fields reach the client (we write strings). */
export function notificationItem(row: Row): NotificationItem {
  const data = stringFields.parse(row.data);
  return asResponse(notificationItemSchema, {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    data,
    created_at: row.created_at,
    read_at: row.read_at,
  });
}
