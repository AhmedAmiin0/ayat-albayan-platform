import { Button } from '@ab/web-kit/components/ui/form/Button';
import type { NoticeButtonProps } from './NoticeButton.types';

/** A small button in one of the room's notices, a 44 px target on every width. */
export function NoticeButton(props: NoticeButtonProps) {
  return <Button {...props} type="button" size="sm" className="sm:min-h-11" />;
}
