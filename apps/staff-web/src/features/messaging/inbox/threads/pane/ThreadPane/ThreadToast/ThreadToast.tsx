import { Toast } from '@ab/web-kit';
import type { ThreadToastProps } from './ThreadToast.types';

export function ThreadToast({ view }: ThreadToastProps) {
  if (!view.notice) return null;
  return <Toast {...view.notice} onDismiss={() => view.setNotice(null)} />;
}
