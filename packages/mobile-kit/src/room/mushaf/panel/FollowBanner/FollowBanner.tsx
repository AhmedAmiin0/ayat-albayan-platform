import { View } from 'react-native';
import { Button } from '../../../../ui';
import { space } from '../../../../theme';
import type { FollowBannerProps } from './FollowBanner.types';
import { useFollowBanner } from './use-follow-banner';

/** The student's line above the page: whose page she sees, and the tap to change it. */
export function FollowBanner(props: FollowBannerProps) {
  const banner = useFollowBanner(props);
  if (!banner.shown) return null;
  return (
    <View style={{ paddingHorizontal: space[3] }}>
      <Button label={banner.text} variant={banner.variant} onPress={banner.toggle} />
    </View>
  );
}
