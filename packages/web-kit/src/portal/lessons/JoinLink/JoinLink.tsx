import { buttonVariants } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './JoinLink.types';

/** Only on a tap: a tab opened by script after the sign-in redirect is blocked as a popup. */
export function JoinLink({ href, label = t.portal.join }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({
        size: 'lg',
        className: 'w-full sm:w-auto sm:justify-self-start',
      })}
    >
      {label}
      <span className="sr-only"> {t.portal.joinLink.newTab}</span>
    </a>
  );
}
