// Contribution record: ../../../AI_ASSISTANCE.md.
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState, type ReactNode } from 'react';
import { Image, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppAlert } from '~/components/AppAlert';
import { useOnboarding } from './Onboarding';
import { Action, AmbientGlow, errorMessage, Page, palette, typography } from './UI';

const slides = [
  {
    image: require('~/assets/onboarding/pin.png'),
    title: 'NÉP',
    body: 'Khám phá những góc giấu kín của thành phố',
  },
  {
    image: require('~/assets/onboarding/map.png'),
    title: 'Lời nhắn giấu theo tọa độ',
    body: 'Mỗi Gem là một lời nhắn ẩn danh gắn chặt với một điểm GPS có thật. Không ai đọc được từ xa.',
  },
  {
    image: require('~/assets/onboarding/radar.png'),
    title: 'Đến tận nơi để mở khóa',
    body: 'Radar dẫn bạn đi từng bước. Chỉ khi đứng trong bán kính 15–20m, bí mật mới hé lộ.',
  },
  {
    image: require('~/assets/onboarding/timer.png'),
    title: 'Mỗi Gem chỉ sống 24 giờ',
    body: 'Chấm Good để tiếp sức cho lời nhắn hay, chọn Trap để nó sớm tan biến. Thành phố luôn có điều mới để tìm.',
  },
];

const splashDots = ['#f54ca8', '#7f52c7', '#3a2a59'];

export function SplashHero({
  subtitle = 'Khám phá những góc giấu kín của thành phố',
  footer,
}: {
  subtitle?: string;
  footer?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.splashSafe}>
      <StatusBar style="light" />
      <AmbientGlow color="#9b2f7e" secondaryColor="#4f267d" cy="68%" opacity={0.32} />
      <View style={styles.splashContainer}>
        <View style={styles.splashMain}>
          <View style={styles.pinStage}>
            <Image
              source={require('~/assets/onboarding/pin.png')}
              style={styles.splashPin}
              resizeMode="contain"
            />
            <LinearGradient
              pointerEvents="none"
              colors={[
                'rgba(11,7,20,0.9)',
                'rgba(11,7,20,0)',
                'rgba(11,7,20,0)',
                'rgba(11,7,20,0.95)',
              ]}
              locations={[0, 0.2, 0.78, 1]}
              style={StyleSheet.absoluteFill}
            />
          </View>
          <Text style={styles.brand} accessibilityRole="header">
            NÉP
          </Text>
          <Text style={styles.splashSubtitle}>{subtitle}</Text>
          <View style={styles.splashDots}>
            {splashDots.map((dotColor) => (
              <View key={dotColor} style={[styles.splashDot, { backgroundColor: dotColor }]} />
            ))}
          </View>
          {footer}
        </View>
        <Text style={styles.credit}>Ba Chàng Lính Ngự Lâm</Text>
      </View>
    </SafeAreaView>
  );
}

export function IntroScreen() {
  const showAlert = useAppAlert();
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const { finishIntro } = useOnboarding();

  const slide = slides[index];
  const first = index === 0;
  const last = index === slides.length - 1;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 24 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
        onPanResponderRelease: (_event, gesture) => {
          if (saving) return;
          if (gesture.dx < -45) {
            setIndex((current) => (current < slides.length - 1 ? current + 1 : current));
          } else if (gesture.dx > 45) {
            setIndex((current) => (current > 0 ? current - 1 : current));
          }
        },
      }),
    [saving]
  );

  async function complete() {
    setSaving(true);
    try {
      await finishIntro();
    } catch (error) {
      showAlert('progressFailed', errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.flex} {...panResponder.panHandlers}>
      <Page
        backdrop={
          first ? (
            <AmbientGlow color="#9b2f7e" secondaryColor="#4f267d" cy="60%" opacity={0.32} />
          ) : undefined
        }
        header={
          <View style={styles.skipRow}>
            {!last && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bỏ qua"
                disabled={saving}
                hitSlop={12}
                onPress={complete}
                style={({ pressed }) => (pressed || saving) && styles.dim}>
                <Text style={styles.skipText}>Bỏ qua</Text>
              </Pressable>
            )}
          </View>
        }
        footer={
          <Action
            title={last ? 'Bắt đầu khám phá' : 'Tiếp tục'}
            icon={last ? 'arrow-forward' : undefined}
            onPress={() => (last ? void complete() : setIndex(index + 1))}
            busy={saving}
          />
        }>
        {first ? (
          <View style={styles.firstStage}>
            <View style={styles.pinStage}>
              <Image source={slide.image} style={styles.splashPin} resizeMode="contain" />
              <LinearGradient
                pointerEvents="none"
                colors={[
                  'rgba(11,7,20,0.88)',
                  'rgba(11,7,20,0)',
                  'rgba(11,7,20,0)',
                  'rgba(11,7,20,0.94)',
                ]}
                locations={[0, 0.2, 0.78, 1]}
                style={StyleSheet.absoluteFill}
              />
            </View>
            <Text style={styles.brand} accessibilityRole="header">
              {slide.title}
            </Text>
            <Text style={styles.splashSubtitle}>{slide.body}</Text>
            <Text style={styles.creditInline}>Ba Chàng Lính Ngự Lâm</Text>
          </View>
        ) : (
          <View style={styles.cardGlow}>
            <View style={styles.artFrame}>
              <Image source={slide.image} style={styles.art} resizeMode="cover" />
            </View>
          </View>
        )}

        <View style={[styles.dots, first && styles.centerDots]}>
          {slides.map(({ title }, step) => {
            const active = step === index;
            return (
              <Pressable
                key={title}
                accessibilityRole="button"
                accessibilityLabel={`Bước ${step + 1} trên ${slides.length}: ${title}`}
                accessibilityState={{ selected: active, disabled: saving }}
                disabled={saving}
                hitSlop={12}
                onPress={() => setIndex(step)}>
                <View style={[styles.dot, active && styles.activeDot]} />
              </Pressable>
            );
          })}
        </View>

        {!first && (
          <>
            <Text style={typography.title} accessibilityRole="header">
              {slide.title}
            </Text>
            <Text style={typography.body}>{slide.body}</Text>
          </>
        )}
      </Page>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  splashSafe: { flex: 1, backgroundColor: palette.bg },
  splashContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 470,
    alignSelf: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
  },
  splashMain: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  firstStage: { alignItems: 'center' },
  pinStage: {
    width: '100%',
    maxWidth: 320,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashPin: { width: '100%', height: '100%' },
  brand: {
    marginTop: -6,
    color: palette.text,
    fontSize: 54,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  splashSubtitle: {
    marginTop: 8,
    maxWidth: 270,
    color: '#b7aacb',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  splashDots: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  splashDot: { width: 7, height: 7, borderRadius: 4 },
  credit: {
    color: '#84789c',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  creditInline: {
    marginTop: 14,
    color: '#84789c',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  skipRow: {
    minHeight: 32,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skipText: {
    color: '#cfc5df',
    fontSize: 14,
    fontWeight: '500',
  },
  dim: { opacity: 0.6 },
  cardGlow: {
    borderRadius: 26,
    boxShadow: '0 0 42px rgba(155, 107, 255, 0.22)',
  },
  artFrame: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: palette.panel,
  },
  art: { width: '100%', height: '100%' },
  dots: {
    marginTop: 14,
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  centerDots: { justifyContent: 'center', marginTop: 16 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4c3f64',
  },
  activeDot: {
    width: 22,
    height: 5,
    borderRadius: 999,
    backgroundColor: palette.pink,
  },
});
