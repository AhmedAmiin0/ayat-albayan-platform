import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { t, AppText, shape, type, useTheme } from '@ab/mobile-kit';
import type { ThreadMediaItem } from '@/booking/shared/contract';
import { useMediaUrl } from './invoice-queries';
import { ReceiptIcon } from './ReceiptIcon';
import { useClockCycle, useViewerTz, whenIn } from '@/core/lib/clock';

interface MediaCardProps {
  phone: string;
  item: ThreadMediaItem;
  /** The file, with its thumbnail when the API has already served it. */
  onPick: (item: ThreadMediaItem, thumbnail: string | null) => void;
}

/** Images fetch a signed URL on mount; past WhatsApp's ~30 days the item is disabled. */
export function MediaCard({ phone, item, onPick }: MediaCardProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { color } = useTheme();
  const image = item.mime.startsWith('image/');
  const file = useMediaUrl(phone, item.message_id, image && !item.expired);
  const uri = file.data?.url ?? null;
  const failed = image && !item.expired && file.isError;
  const when = whenIn(new Date(item.created_at), tz, cycle);
  const small = {
    fontFamily: type.ui[400],
    fontSize: type.size.xs,
    lineHeight: type.lineHeight(type.size.xs),
    color: color.ink2,
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={cardLabel(when, { expired: item.expired, failed })}
      accessibilityState={{ disabled: item.expired }}
      disabled={item.expired}
      onPress={() => (failed ? void file.refetch() : onPick(item, uri))}
      style={{
        width: 104,
        minHeight: 44,
        gap: 4,
        padding: 4,
        borderRadius: shape.radius.md,
        borderWidth: 1,
        borderColor: color.ruleInput,
        backgroundColor: color.raised,
      }}
    >
      <View style={{ height: 96, borderRadius: shape.radius.sm, backgroundColor: color.sunk, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 4, overflow: 'hidden' }}>
        <Tile {...{ uri, image, expired: item.expired, failed }} />
      </View>
      <AppText numberOfLines={2} style={small}>
        {item.caption ?? when}
      </AppText>
    </Pressable>
  );
}

/** The date, and why the card cannot open the file now: it expired, or its thumbnail failed. */
function cardLabel(when: string, p: { expired: boolean; failed: boolean }): string {
  if (p.expired) return `${when} · ${t.booking.invoice.expiredBadge}`;
  return p.failed ? `${when} · ${t.booking.invoice.thumbRetry}` : when;
}

/** The 96pt tile: the thumbnail, the PDF icon, the expired badge, the failure, or a spinner. */
function Tile(p: { uri: string | null; image: boolean; expired: boolean; failed: boolean }) {
  const { color } = useTheme();
  const small = { fontFamily: type.ui[400], fontSize: type.size.xs, lineHeight: type.lineHeight(type.size.xs), color: color.ink2, textAlign: 'center' as const };
  if (p.uri) return <Image source={{ uri: p.uri }} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} />;
  if (!p.image) {
    return (
      <>
        <ReceiptIcon />
        <AppText style={{ ...small, fontFamily: type.ui[600], color: color.ink }}>
          {t.booking.mobile.pdfFile}
        </AppText>
      </>
    );
  }
  if (p.expired)
    return (
      <AppText style={{ ...small, fontFamily: type.ui[600], color: color.ink }}>
        {t.booking.invoice.expiredBadge}
      </AppText>
    );
  if (p.failed) return <AppText style={small}>{t.booking.invoice.thumbRetry}</AppText>;
  return <ActivityIndicator accessibilityRole="progressbar" accessibilityLabel={t.common.loading} color={color.ink3} />;
}
