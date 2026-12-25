import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEFAULT_POLICY } from '~/components/hunt/geo';
import { LanguageDropdown } from '~/components/LanguageDropdown';
import { ResetOnboardingButton } from '~/components/onboarding/ResetOnboardingButton';
import { AmbientGlow, palette } from '~/components/onboarding/UI';
import { PremiumBadge, PremiumBanner } from '~/components/premium/PremiumUI';
import {
  ChangePasswordModal,
  ChangeUsernameModal,
  checkLatestRelease,
  RELEASES_URL,
  type ReleaseCheckResult,
} from '~/components/profile/ProfileSections';
import { useAppSelector } from '~/store/store';

export default function ProfileTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const profile = useAppSelector((s) => s.nep.profile);
  const pass = useAppSelector((s) => s.nep.pass);
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;

  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [releaseInfo, setReleaseInfo] = useState<ReleaseCheckResult | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const currentVersion = Constants.expoConfig?.version ?? '1.0.0';

  async function handleCheckUpdate() {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateError(null);
    try {
      const result = await checkLatestRelease(currentVersion);
      setReleaseInfo(result);
    } catch {
      setUpdateError(t('profile.updateCheckError'));
    } finally {
      setCheckingUpdate(false);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <AmbientGlow color="#8c3296" secondaryColor="#4c2d96" cy="18%" opacity={0.24} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{t('nav.profile')}</Text>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={26} color={palette.pinkText} />
          </View>

          <View style={styles.profileMeta}>
            <Text style={styles.nickname}>{profile?.username || t('profile.anonymous')}</Text>
            {pass?.plan === 'pro' && <PremiumBadge />}
            <Pressable onPress={() => setShowUsernameModal(true)} hitSlop={6}>
              <Text style={styles.changeUsernameLink}>{t('profile.changeUsername')}</Text>
            </Pressable>
          </View>
        </View>

        <PremiumBanner pass={pass} onPress={() => router.push('/premium')} />

        {/* Account & Password Change */}
        <View style={styles.policyCard}>
          <Text style={styles.sectionTitle}>{t('profile.accountTitle')}</Text>
          {profile?.email ? (
            <>
              <Text style={styles.ruleLine}>
                {t('profile.linkedEmail')}: {profile.email}
              </Text>
              <Pressable onPress={() => setShowPasswordModal(true)} style={styles.actionRow}>
                <View style={styles.actionLeft}>
                  <Ionicons name="key-outline" size={18} color={palette.pinkText} />
                  <Text style={styles.actionLabel}>{t('profile.changePassword')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={palette.muted} />
              </Pressable>
            </>
          ) : (
            <Text style={styles.sub}>{t('profile.noEmail')}</Text>
          )}
        </View>

        {/* App Update from GitHub Releases */}
        <View style={styles.policyCard}>
          <Text style={styles.sectionTitle}>{t('profile.updateTitle')}</Text>
          <Text style={styles.ruleLine}>
            {t('profile.currentVersion', { version: currentVersion })}
          </Text>

          <Pressable
            onPress={() => void handleCheckUpdate()}
            disabled={checkingUpdate}
            style={styles.actionRow}>
            <View style={styles.actionLeft}>
              {checkingUpdate ? (
                <ActivityIndicator size="small" color={palette.cyan} />
              ) : (
                <Ionicons name="cloud-download-outline" size={18} color={palette.cyan} />
              )}
              <Text style={styles.actionLabel}>
                {checkingUpdate ? t('profile.checkingUpdate') : t('profile.checkUpdate')}
              </Text>
            </View>
            <Ionicons name="refresh-outline" size={17} color={palette.muted} />
          </Pressable>

          {releaseInfo && (
            <View style={styles.updateResultBox}>
              <Text style={[styles.updateStatus, releaseInfo.hasUpdate && { color: palette.cyan }]}>
                {releaseInfo.hasUpdate
                  ? t('profile.updateAvailable', { tag: releaseInfo.tagName })
                  : t('profile.upToDate', { tag: releaseInfo.tagName })}
              </Text>
              <Pressable
                onPress={() => void Linking.openURL(releaseInfo.apkUrl ?? releaseInfo.releaseUrl)}
                style={styles.downloadBtn}>
                <Ionicons name="download-outline" size={16} color={palette.text} />
                <Text style={styles.downloadBtnText}>
                  {releaseInfo.apkUrl ? t('profile.downloadApk') : t('profile.openReleases')}
                </Text>
              </Pressable>
            </View>
          )}

          {updateError && (
            <View style={styles.updateResultBox}>
              <Text style={styles.updateErrorText}>{updateError}</Text>
              <Pressable
                onPress={() => void Linking.openURL(RELEASES_URL)}
                style={styles.downloadBtn}>
                <Ionicons name="open-outline" size={16} color={palette.text} />
                <Text style={styles.downloadBtnText}>{t('profile.openReleases')}</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.policyCard}>
          <Text style={styles.sectionTitle}>{t('profile.rules')}</Text>
          <Text style={styles.ruleLine}>
            • {t('profile.radius', { radius: policy.unlock_radius_m })}
          </Text>
          <Text style={styles.ruleLine}>
            • {t('profile.accuracy', { accuracy: policy.max_accuracy_m })}
          </Text>
          <Text style={styles.ruleLine}>
            •{' '}
            {t('profile.votes', {
              good: Math.round(policy.good_delta_seconds / 3600),
              trap: Math.round(policy.trap_delta_seconds / 3600),
            })}
          </Text>
        </View>

        <View style={styles.policyCard}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {t('settings.title')}
          </Text>
          <LanguageDropdown />
        </View>

        <ResetOnboardingButton />
      </ScrollView>

      <ChangeUsernameModal
        visible={showUsernameModal}
        currentUsername={profile?.username ?? ''}
        onClose={() => setShowUsernameModal(false)}
      />

      {profile?.email && (
        <ChangePasswordModal
          visible={showPasswordModal}
          email={profile.email}
          onClose={() => setShowPasswordModal(false)}
        />
      )}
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
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(245, 76, 168, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
  changeUsernameLink: {
    color: palette.pinkText,
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 2,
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: palette.panelElevated,
    borderWidth: 1,
    borderColor: palette.border,
    marginTop: 2,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionLabel: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  updateResultBox: {
    marginTop: 4,
    padding: 12,
    borderRadius: 14,
    backgroundColor: palette.panelElevated,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 10,
  },
  updateStatus: {
    color: '#86efac',
    fontSize: 13,
    fontWeight: '700',
  },
  updateErrorText: {
    color: palette.gold,
    fontSize: 12.5,
  },
  downloadBtn: {
    height: 40,
    borderRadius: 12,
    backgroundColor: palette.pink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  downloadBtnText: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '800',
  },
});
