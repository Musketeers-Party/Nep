import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEFAULT_POLICY } from '~/components/hunt/geo';
import { ResetOnboardingButton } from '~/components/onboarding/ResetOnboardingButton';
import { AmbientGlow, palette } from '~/components/onboarding/UI';
import { PremiumBadge, PremiumBanner } from '~/components/premium/PremiumUI';
import { useAppSelector } from '~/store/store';

export default function ProfileTab() {
  const router = useRouter();
  const profile = useAppSelector((s) => s.nep.profile);
  const pass = useAppSelector((s) => s.nep.pass);
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;
  const unlockedCount = useAppSelector((s) => Object.keys(s.nep.unlockedById).length);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AmbientGlow color="#8c3296" secondaryColor="#4c2d96" cy="18%" opacity={0.24} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Hồ sơ</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={26} color={palette.pinkText} />
          </View>
          <View style={styles.profileMeta}>
            <Text style={styles.nickname}>{profile?.username || 'Người khám phá ẩn danh'}</Text>
            {pass?.plan === 'pro' && <PremiumBadge />}
            <Text style={styles.sub}>Đã mở khóa {unlockedCount} Gem trong phiên</Text>
          </View>
        </View>

        <PremiumBanner pass={pass} onPress={() => router.push('/premium')} />

        <View style={styles.policyCard}>
          <Text style={styles.sectionTitle}>Quy tắc săn Gem hiện tại</Text>
          <Text style={styles.ruleLine}>• Bán kính mở khóa: ≤ {policy.unlock_radius_m}m</Text>
          <Text style={styles.ruleLine}>• Sai số GPS tối đa: ≤ {policy.max_accuracy_m}m</Text>
          <Text style={styles.ruleLine}>
            • Good: +{Math.round(policy.good_delta_seconds / 3600)} giờ · Trap:{' '}
            {Math.round(policy.trap_delta_seconds / 3600)} giờ
          </Text>
        </View>

        <ResetOnboardingButton />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 16,
  },
  title: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '800',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(245, 76, 168, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMeta: {
    flex: 1,
    gap: 3,
  },
  nickname: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800',
  },
  sub: {
    color: palette.muted,
    fontSize: 12.5,
  },
  policyCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 8,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  ruleLine: {
    color: '#d8cde8',
    fontSize: 13.5,
    lineHeight: 20,
  },
});
