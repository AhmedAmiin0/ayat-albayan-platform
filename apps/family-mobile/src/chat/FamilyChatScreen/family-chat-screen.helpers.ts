import type { ZoomPhotoProps } from '@ab/mobile-kit';
import type { ResourceRef } from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { portalResources } from '@/portal';
import { openFile } from '@/ui';

/**
 * A resource card's signed link, read from its lesson's list: a picture opens in the app's viewer,
 * anything else in the phone's own app.
 */
export async function openResource(
  client: QueryClient,
  ref: ResourceRef & { studentId: string },
  show: (picture: ZoomPhotoProps) => void,
): Promise<void> {
  const ids = { studentId: ref.studentId, lessonId: ref.lessonId };
  const list = await client.query(portalResources.portalListQuery(ids));
  const item = list.items.find((i) => i.id === ref.resourceId);
  if (!item?.url) throw new Error('resource_gone');
  await openFile({ url: item.url, mime: item.mime, title: item.title }, show);
}
