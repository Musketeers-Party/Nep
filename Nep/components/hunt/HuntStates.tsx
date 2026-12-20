import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Action, AmbientGlow, palette, typography } from '~/components/onboarding/UI';

export function EmptyHuntState({
  title = 'Khu vực này còn yên ắng',
  body = 'Chưa có Gem nào trong bán kính 100m. Hãy là người đầu tiên để lại dấu vết, hoặc ghé Hot Zone gần nhất.',
  primaryLabel = 'Tìm Hot Zone gần nhất',
  onPrimary,
  secondaryLabel = 'Làm mới',
  onSecondary,
  onMinimize,
}: {
  title?: string;
  body?: string;
  primaryLabel?: string;
  onPrimary?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  onMinimize?: () => void;
}) {
  return (
    <View style={styles.emptyCard}>
      {onMinimize && (
        <Pressable
          onPress={onMinimize}
          accessibilityLabel="Thu nhỏ thông báo"
          hitSlop={10}
          style={styles.minimizeBtn}>
          <Ionicons name="chevron-down" size={18} color={palette.muted} />
        </Pressable>
      )}
      <View style={styles.emptyRadarBadge}>
        <Ionicons name="radio-outline" size={26} color={palette.purple} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {onPrimary && (
        <View style={styles.fullWidth}>
          <Action title={primaryLabel} icon="flame-outline" onPress={onPrimary} />
        </View>
      )}
      {onSecondary && (
        <Pressable onPress={onSecondary} style={styles.secondaryBtn}>
          <Ionicons name="refresh-outline" size={16} color={palette.muted} />
          <Text style={styles.secondaryText}>{secondaryLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const LOCATION_TIPS = [
  'Bật Dịch vụ vị trí trong Cài đặt điện thoại',
  'Cho phép Nép dùng vị trí chính xác',
  'Tránh hầm xe hoặc phòng kín',
] as const;

export function LocationErrorState({
  message,
  onRetry,
}: {
  message?: string | null;
  onRetry: () => void;
}) {
  return (
    <View style={styles.errorContainer}>
      <AmbientGlow color="#b8325c" secondaryColor="#5b3cc4" cy="26%" opacity={0.28} />
      <View style={styles.errorGraphic}>
        <Svg width={180} height={180} viewBox="0 0 180 180" style={StyleSheet.absoluteFill}>
          <Circle cx={90} cy={90} r={84} stroke="rgba(245, 76, 168, 0.14)" strokeWidth={1.2} />
          <Circle cx={90} cy={90} r={58} stroke="rgba(245, 76, 168, 0.22)" strokeWidth={1.2} />
          <Circle cx={90} cy={90} r={34} stroke="rgba(245, 76, 168, 0.34)" strokeWidth={1.2} />
        </Svg>
        <View style={styles.errorIconCircle}>
          <LinearGradient
            colors={['rgba(245, 76, 168, 0.24)', 'rgba(155, 107, 255, 0.16)']}
            style={StyleSheet.absoluteFill}
          />
          <Ionicons name="location-outline" size={28} color={palette.pink} />
        </View>
      </View>

      <Text style={[typography.title, typography.center, styles.errorTitle]}>
        Không xác định được vị trí
      </Text>
      <Text style={[typography.body, typography.center, styles.errorBody]}>
        {message ||
          'Nép cần GPS để dẫn đường và mở khóa Gem. Hãy bật Dịch vụ vị trí hoặc di chuyển ra nơi thoáng hơn.'}
      </Text>

      <View style={styles.tipsPanel}>
        {LOCATION_TIPS.map((tip, idx) => (
          <View key={tip} style={styles.tipRow}>
            <View style={styles.tipNumber}>
              <Text style={styles.tipNumberText}>{idx + 1}</Text>
            </View>
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
      </View>

      <View style={styles.errorActions}>
        <Action
          title="Mở Cài đặt vị trí"
          icon="settings-outline"
          onPress={() => Linking.openSettings()}
        />
        <Pressable onPress={onRetry} style={styles.retryBtn}>
          <Ionicons name="refresh-outline" size={17} color={palette.text} />
          <Text style={styles.retryText}>Thử lại</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    borderRadius: 24,
    padding: 22,
    backgroundColor: 'rgba(22, 16, 37, 0.92)',
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    gap: 12,
  },
  minimizeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyRadarBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(155, 107, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(155, 107, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyBody: {
    color: palette.muted,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  fullWidth: {
    width: '100%',
    marginTop: 4,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  secondaryText: {
    color: palette.muted,
    fontSize: 13.5,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: palette.bg,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorGraphic: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.4)',
  },
  errorTitle: {
    marginBottom: 8,
  },
  errorBody: {
    marginBottom: 20,
    maxWidth: 320,
  },
  tipsPanel: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    gap: 12,
    marginBottom: 22,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tipNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(155, 107, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipNumberText: {
    color: palette.purple,
    fontSize: 12,
    fontWeight: '800',
  },
  tipText: {
    flex: 1,
    color: '#dcd3ee',
    fontSize: 13.5,
  },
  errorActions: {
    width: '100%',
    gap: 10,
  },
  retryBtn: {
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.panel,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  retryText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
