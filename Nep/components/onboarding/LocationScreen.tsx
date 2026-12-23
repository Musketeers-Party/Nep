import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useAppAlert } from '~/components/AppAlert';
import { useOnboarding } from './Onboarding';
import { Action, AmbientGlow, errorMessage, Page, palette, typography } from './UI';

const points = [
  {
    icon: 'lock-closed-outline',
    color: palette.pink,
    bg: 'rgba(245, 76, 168, 0.14)',
    border: 'rgba(245, 76, 168, 0.34)',
    label: 'location.unlock',
  },
  {
    icon: 'eye-off-outline',
    color: palette.purple,
    bg: 'rgba(155, 107, 255, 0.14)',
    border: 'rgba(155, 107, 255, 0.34)',
    label: 'location.private',
  },
  {
    icon: 'settings-outline',
    color: palette.cyan,
    bg: 'rgba(51, 209, 235, 0.14)',
    border: 'rgba(51, 209, 235, 0.34)',
    label: 'location.settings',
  },
] as const;

export function LocationScreen() {
  const { t } = useTranslation();
  const showAlert = useAppAlert();
  const { requestLocation, canAskLocation } = useOnboarding();
  const [busy, setBusy] = useState(false);

  async function allow() {
    setBusy(true);
    try {
      if (canAskLocation) await requestLocation();
      else await Linking.openSettings();
    } catch (error) {
      showAlert('locationFailed', errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function remindLater() {
    showAlert('locationRequired', 'locationRequired', {
      variant: 'location',
      action: { title: canAskLocation ? 'allowLocation' : 'openSettings', onPress: allow },
    });
  }

  return (
    <Page
      alignCenter
      backdrop={<AmbientGlow color="#b23a98" secondaryColor="#6e42c1" cy="28%" opacity={0.3} />}
      footer={
        <>
          <Action
            title={canAskLocation ? t('location.allow') : t('location.openSettings')}
            icon="locate-outline"
            onPress={allow}
            busy={busy}
          />
          <Action title={t('common.later')} kind="link" disabled={busy} onPress={remindLater} />
        </>
      }>
      <View
        style={styles.art}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Svg width={220} height={220} viewBox="0 0 220 220" style={StyleSheet.absoluteFill}>
          <Circle cx={110} cy={110} r={104} stroke="rgba(182, 108, 198, 0.22)" strokeWidth={1.2} />
          <Circle cx={110} cy={110} r={76} stroke="rgba(182, 108, 198, 0.28)" strokeWidth={1.2} />
          <Circle cx={110} cy={110} r={48} stroke="rgba(214, 118, 206, 0.36)" strokeWidth={1.2} />
        </Svg>

        <View style={styles.centerPin}>
          <LinearGradient
            colors={['#f54ca8', '#8c5cf6']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Ionicons name="location-outline" size={30} color={palette.text} />
        </View>

        <View style={[styles.orbitBadge, styles.badgeText]}>
          <Text style={styles.badgeLetter}>T</Text>
        </View>
        <View style={[styles.orbitBadge, styles.badgeVoice]}>
          <Ionicons name="mic-outline" size={14} color={palette.text} />
        </View>
        <View style={[styles.orbitBadge, styles.badgePhoto]}>
          <Ionicons name="image-outline" size={14} color={palette.text} />
        </View>
      </View>

      <Text accessibilityRole="header" style={[typography.title, typography.center, styles.title]}>
        {t('location.title')}
      </Text>
      <Text style={[typography.body, typography.center, styles.subtitle]}>
        {t('location.body')}
      </Text>

      <View style={styles.panel}>
        {points.map((point) => (
          <View key={point.icon} style={styles.point}>
            <View
              style={[styles.pointBadge, { backgroundColor: point.bg, borderColor: point.border }]}>
              <Ionicons name={point.icon} size={17} color={point.color} />
            </View>
            <Text style={styles.pointText}>{t(point.label)}</Text>
          </View>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  art: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 220,
    height: 220,
    marginBottom: 8,
  },
  centerPin: {
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 34px rgba(245, 76, 168, 0.55)',
  },
  orbitBadge: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  badgeText: {
    top: 28,
    left: 22,
    backgroundColor: '#251028',
    borderColor: palette.pink,
    boxShadow: '0 0 14px rgba(245, 76, 168, 0.7)',
  },
  badgeVoice: {
    top: 48,
    right: 26,
    backgroundColor: '#1b1232',
    borderColor: palette.purple,
    boxShadow: '0 0 14px rgba(155, 107, 255, 0.7)',
  },
  badgePhoto: {
    bottom: 22,
    right: 44,
    backgroundColor: '#0e1f2f',
    borderColor: palette.cyan,
    boxShadow: '0 0 14px rgba(51, 209, 235, 0.7)',
  },
  badgeLetter: { color: palette.text, fontSize: 13, fontWeight: '700' },
  title: { fontSize: 25, lineHeight: 32 },
  subtitle: { maxWidth: 300, alignSelf: 'center', marginBottom: 8 },
  panel: {
    gap: 14,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: '#140f24',
  },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pointBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: { flex: 1, color: '#dfd6ef', fontSize: 13.5, lineHeight: 19 },
});
