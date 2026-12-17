import { Button } from '@ab/web-kit/components/ui/form/Button';
import type { FollowBannerProps } from './FollowBanner.types';
import { useFollowBanner } from './use-follow-banner';

/** The student's line above the page: whose page she sees, and the tap to change it. */
export function FollowBanner(props: FollowBannerProps) {
  const banner = useFollowBanner(props);
  if (!banner.shown) return null;
  return (
    <Button
      type="button"
      variant="secondary"
      data-testid="mushaf-follow-me"
      aria-pressed={!banner.browsing}
      className="w-full whitespace-normal aria-pressed:border-lapis aria-pressed:bg-lapis-wash aria-pressed:text-lapis"
      onClick={banner.toggle}
    >
      {banner.text}
    </Button>
  );
}
