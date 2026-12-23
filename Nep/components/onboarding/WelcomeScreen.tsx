// Contribution record: ../../../AI_ASSISTANCE.md.
import { isRunningInExpoGo } from 'expo';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { useAppAlert } from '~/components/AppAlert';
import { supabase } from '~/utils/supabase';

import { signInWithGoogle } from './oauth';
import { Action, AmbientGlow, errorMessage, Page, palette, typography } from './UI';

function WelcomeMapBackdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice">
        <Line x1="-30" y1="70" x2="420" y2="230" stroke="#2c214a" strokeWidth="6" />
        <Line x1="-20" y1="180" x2="310" y2="-20" stroke="#261c42" strokeWidth="5" />
        <Line x1="80" y1="-20" x2="220" y2="390" stroke="#231a3d" strokeWidth="4" />
        <Line x1="330" y1="-10" x2="170" y2="410" stroke="#231a3d" strokeWidth="5" />
        <Line x1="-20" y1="300" x2="410" y2="160" stroke="#1e1636" strokeWidth="3" />
        <Line x1="20" y1="420" x2="380" y2="310" stroke="#1b1430" strokeWidth="3" />
        <Path
          d="M -20 95 Q 110 140 210 95 T 420 120"
          stroke="#211b3b"
          strokeWidth="12"
          fill="none"
        />
        <Circle cx="282" cy="242" r="32" stroke="#231a3d" strokeWidth="4" fill="none" />
        <SvgText
          x="74"
          y="108"
          fill="#625482"
          fontSize="10"
          fontWeight="600"
          opacity="0.45"
          transform="rotate(11 74 108)">
          Kênh Nhiêu Lộc
        </SvgText>
        <SvgText
          x="252"
          y="160"
          fill="#6e608f"
          fontSize="13"
          fontWeight="700"
          letterSpacing="3"
          opacity="0.32">
          BÌNH THẠNH
        </SvgText>
        <SvgText
          x="74"
          y="338"
          fill="#6e608f"
          fontSize="14"
          fontWeight="700"
          letterSpacing="4"
          opacity="0.28">
          QUẬN 3
        </SvgText>
      </Svg>
      <LinearGradient
        colors={['rgba(11,7,20,0.2)', 'rgba(11,7,20,0.72)', palette.bg]}
        locations={[0, 0.45, 0.72]}
        style={StyleSheet.absoluteFill}
      />
      <AmbientGlow color="#b23a98" secondaryColor="#5b3cc4" cy="24%" opacity={0.3} />
    </View>
  );
}

export function WelcomeScreen() {
  const showAlert = useAppAlert();
  const router = useRouter();
  const [pending, setPending] = useState<'google' | 'guest'>();

  async function signIn(method: 'google' | 'guest') {
    if (method === 'google' && isRunningInExpoGo()) {
      showAlert('googleFailed', 'androidBuild');
      return;
    }
    setPending(method);
    try {
      if (method === 'google') {
        await signInWithGoogle();
      } else {
        const { error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
      }
    } catch (error) {
      showAlert(method === 'google' ? 'googleFailed' : 'loginFailed', errorMessage(error));
    } finally {
      setPending(undefined);
    }
  }

  return (
    <Page
      alignCenter
      backdrop={<WelcomeMapBackdrop />}
      footer={
        <Text style={styles.legal}>
          Khi tiếp tục, bạn đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư của Nép.
        </Text>
      }>
      <View style={styles.hero}>
        <View style={styles.markGlow}>
          <View style={styles.markFrame}>
            <Image source={require('~/assets/onboarding/pin.png')} style={styles.mark} />
          </View>
        </View>
        <Text
          accessibilityRole="header"
          style={[typography.title, typography.center, styles.title]}>
          Chào mừng đến với Nép
        </Text>
        <Text style={[typography.body, typography.center, styles.subtitle]}>
          Đăng nhập để bắt đầu săn Gem. Danh tính của bạn luôn ẩn với người chơi khác.
        </Text>
      </View>

      <View style={styles.actions}>
        <Action
          title="Tiếp tục với Google"
          icon="logo-google"
          disabled={pending === 'guest'}
          busy={pending === 'google'}
          onPress={() => signIn('google')}
        />
        <Action
          title="Tiếp tục bằng email"
          kind="secondary"
          disabled={pending !== undefined}
          onPress={() => router.push('/(onboarding)/email')}
        />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>hoặc</Text>
          <View style={styles.dividerLine} />
        </View>

        <Action
          title="Dạo một vòng, chưa cần tài khoản"
          kind="link"
          disabled
          busy={pending === 'guest'}
          onPress={() => signIn('guest')}
        />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 12 },
  markGlow: {
    borderRadius: 24,
    boxShadow: '0 0 36px rgba(245, 76, 168, 0.28)',
  },
  markFrame: {
    width: 96,
    height: 96,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: palette.panel,
  },
  mark: { width: '100%', height: '100%' },
  title: { marginTop: 22, fontSize: 26 },
  subtitle: { marginTop: 8, maxWidth: 300 },
  actions: { marginTop: 26, gap: 12 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
    marginBottom: 2,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#251d3b' },
  dividerText: { color: '#796d91', fontSize: 12 },
  legal: {
    color: '#6e6386',
    fontSize: 11.5,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 290,
    alignSelf: 'center',
  },
});
