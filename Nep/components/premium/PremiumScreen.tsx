// Contribution record: ../../../AI_ASSISTANCE.md.
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { uuidv7 } from 'uuidv7';

import { AmbientGlow, palette } from '~/components/onboarding/UI';
import { refresh } from '~/store/nep';
import { checkout, loadPass } from '~/store/passes';
import { useAppDispatch, useAppSelector } from '~/store/store';
import { ApiCode } from '~/types/api';
import type { UUID } from '~/types/shared';
import { ApiError } from '~/utils/api';
import {
  formatPassDate,
  PREMIUM_FEATURES,
  PREMIUM_PLANS,
  PremiumBadge,
  premiumGradient,
  type PlanId,
} from './PremiumUI';

// The server only simulates checkout on the QA environment (services/passService.ts).
const CHECKOUT_ENABLED = process.env.EXPO_PUBLIC_NEP_ENV === 'qa';

type Notice = { tone: 'info' | 'error' | 'success'; text: string };

const noticeIcons = {
  info: 'information-circle-outline',
  error: 'alert-circle-outline',
  success: 'checkmark-circle-outline',
} as const;

const noticeColors = {
  info: palette.gold,
  error: palette.pinkText,
  success: palette.cyan,
};

export function PremiumScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const pass = useAppSelector((s) => s.nep.pass);
  const anonymous = useAppSelector((s) => s.nep.profile?.anonymous);
  const isPro = pass?.plan === 'pro';
  const { width, height } = useWindowDimensions();
  // 240pt on the 390×844 Figma frame; shrink on short screens so the button stays in view.
  const heroSize = Math.round(Math.min(240, width * 0.62, height * 0.285));

  const [plan, setPlan] = useState<PlanId>('yearly');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  // Reuse one idempotency key across retries so a repeated tap cannot grant the pass twice.
  const checkoutKey = useRef<UUID>(uuidv7() as UUID);

  useEffect(() => {
    refresh(dispatch(loadPass()));
  }, [dispatch]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/(drawer)/(tabs)');
  }

  async function upgrade() {
    if (!CHECKOUT_ENABLED) {
      setNotice({
        tone: 'info',
        text: 'Bản thử nghiệm chưa mở thanh toán. Mọi tính năng cốt lõi của Nép vẫn miễn phí.',
      });
      return;
    }
    if (anonymous !== false) {
      setNotice({
        tone: 'info',
        text: 'Gói Premium cần tài khoản Google hoặc email. Tài khoản khách sẽ mất gói khi cài lại ứng dụng.',
      });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      await dispatch(checkout(checkoutKey.current));
      setNotice({ tone: 'success', text: 'Đã kích hoạt Nép Premium cho tài khoản của bạn.' });
    } catch (error) {
      setNotice({ tone: 'error', text: checkoutErrorText(error) });
    } finally {
      setBusy(false);
    }
  }

  const until = formatPassDate(pass?.pro_expires_at);
  let footnote = 'Thanh toán sẽ mở trong bản phát hành chính thức.';
  if (CHECKOUT_ENABLED) footnote = 'Bản QA dùng thanh toán mô phỏng, không trừ tiền thật.';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <AmbientGlow color="#a0307f" secondaryColor="#4c2d96" cy="14%" opacity={0.3} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.heroRow}>
          <View style={[styles.heroGlow, { width: heroSize, height: heroSize }]}>
            <View style={styles.hero}>
              <Image
                source={require('~/assets/onboarding/pin.png')}
                style={styles.heroImage}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng"
            hitSlop={8}
            onPress={close}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
            <Ionicons name="close" size={20} color={palette.text} />
          </Pressable>
        </View>

        <View style={styles.badgeRow}>
          <PremiumBadge />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Nép Premium
        </Text>
        <Text style={styles.subtitle}>
          Cá nhân hóa hành trình, không bán lợi thế: 100% tính năng cốt lõi vẫn miễn phí.
        </Text>

        <View style={styles.features}>
          {PREMIUM_FEATURES.map((feature) => (
            <View key={feature.label} style={styles.featureRow}>
              <LinearGradient
                colors={['#f54ca8', '#8b5cff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.featureIcon}>
                <Ionicons name={feature.icon} size={16} color={palette.text} />
              </LinearGradient>
              <Text style={styles.featureText}>{feature.label}</Text>
              {!feature.available && (
                <View style={styles.soonTag}>
                  <Text style={styles.soonText}>Sắp có</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {isPro ? (
          <View style={[styles.planCard, styles.planCardActive, styles.activeCard]}>
            <View style={styles.planHeader}>
              <Text style={styles.planLabel}>Gói của bạn</Text>
              <View style={styles.tag}>
                <Ionicons name="checkmark-circle" size={12} color={palette.cyan} />
                <Text style={styles.tagText}>Đang hoạt động</Text>
              </View>
            </View>
            <Text style={styles.planPrice}>Nép Premium</Text>
            <Text style={styles.planPeriod}>
              {until ? `Hiệu lực đến ${until}` : 'Đang áp dụng cho tài khoản này'}
            </Text>
          </View>
        ) : (
          <View style={styles.plans} accessibilityRole="radiogroup">
            {PREMIUM_PLANS.map((option) => {
              const selected = option.id === plan;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${option.label}, ${option.price} ${option.period}`}
                  onPress={() => setPlan(option.id)}
                  style={[styles.planCard, selected && styles.planCardActive]}>
                  <View style={styles.planHeader}>
                    <Text style={styles.planLabel}>{option.label}</Text>
                    {option.badge && (
                      <View style={styles.tag}>
                        <Ionicons name="sparkles-outline" size={11} color={palette.cyan} />
                        <Text style={styles.tagText}>{option.badge}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.planPrice}>
                    {option.price}
                    <Text style={styles.planPeriod}> {option.period}</Text>
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.spacer} />

        <View style={styles.footer}>
          {notice && (
            <View style={[styles.notice, { borderColor: `${noticeColors[notice.tone]}66` }]}>
              <Ionicons
                name={noticeIcons[notice.tone]}
                size={16}
                color={noticeColors[notice.tone]}
              />
              <Text style={[styles.noticeText, { color: noticeColors[notice.tone] }]}>
                {notice.text}
              </Text>
            </View>
          )}
          {isPro ? (
            <PremiumButton
              title="Tiếp tục săn Gem"
              icon={<Ionicons name="compass-outline" size={20} color={palette.text} />}
              onPress={close}
            />
          ) : (
            <>
              <PremiumButton
                title="Nâng cấp Premium"
                icon={
                  <MaterialCommunityIcons name="crown-outline" size={21} color={palette.text} />
                }
                busy={busy}
                onPress={() => void upgrade()}
              />
              <Text style={styles.footnote}>{footnote}</Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function checkoutErrorText(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === ApiCode.NetworkError)
      return 'Mất kết nối mạng. Kiểm tra kết nối rồi thử lại.';
    if (error.code === ApiCode.Forbidden) return 'Tài khoản này chưa thể nâng cấp Premium.';
    if (error.code === ApiCode.InProgress) return 'Yêu cầu nâng cấp đang được xử lý, vui lòng đợi.';
  }
  return 'Không thể nâng cấp lúc này. Vui lòng thử lại sau.';
}

function PremiumButton({
  title,
  icon,
  onPress,
  busy,
}: {
  title: string;
  icon: ReactNode;
  onPress: () => void;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.buttonGlow, (pressed || busy) && styles.pressed]}>
      <LinearGradient
        colors={premiumGradient}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.button}>
        {busy ? (
          <ActivityIndicator color={palette.text} />
        ) : (
          <>
            {icon}
            <Text style={styles.buttonLabel}>{title}</Text>
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 16,
  },
  heroRow: {
    alignItems: 'center',
  },
  heroGlow: {
    borderRadius: 24,
    boxShadow: '0 0 42px rgba(245, 76, 168, 0.28)',
  },
  hero: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#05030a',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 0,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(22, 16, 37, 0.85)',
    borderWidth: 1,
    borderColor: palette.border,
  },
  pressed: { opacity: 0.7 },
  badgeRow: {
    marginTop: 16,
  },
  title: {
    marginTop: 10,
    color: palette.text,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 38,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 6,
    color: '#b7aacb',
    fontSize: 14.5,
    lineHeight: 21,
  },
  features: {
    marginTop: 18,
    gap: 12,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    color: '#ece6f7',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  soonTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  soonText: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  plans: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  planCard: {
    flex: 1,
    minHeight: 78,
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.panel,
  },
  planCardActive: {
    borderWidth: 1.5,
    borderColor: palette.pink,
    backgroundColor: '#24142f',
    boxShadow: '0 0 22px rgba(245, 76, 168, 0.3)',
  },
  activeCard: {
    flex: 0,
    marginTop: 22,
  },
  planHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  planLabel: {
    color: '#b9abd3',
    fontSize: 14,
    fontWeight: '700',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(51, 209, 235, 0.45)',
    backgroundColor: 'rgba(51, 209, 235, 0.12)',
  },
  tagText: {
    color: palette.cyan,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  planPrice: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  planPeriod: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 24,
  },
  footer: {
    gap: 10,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: 'rgba(22, 16, 37, 0.92)',
  },
  noticeText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  buttonGlow: {
    borderRadius: 999,
    boxShadow: '0 8px 24px rgba(245, 76, 168, 0.38)',
  },
  button: {
    minHeight: 56,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  buttonLabel: {
    color: palette.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    textShadowColor: 'rgba(65, 16, 92, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  footnote: {
    color: palette.subtle,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
});
