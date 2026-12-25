import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Action, errorMessage, Field, palette } from '~/components/onboarding/UI';
import { useAppDispatch } from '~/store/store';
import { changeUsername } from '~/store/users';
import { supabase } from '~/utils/supabase';

export const RELEASES_URL = 'https://github.com/Musketeers-Party/Nep/releases';
const RELEASES_API_URL = 'https://api.github.com/repos/Musketeers-Party/Nep/releases?per_page=5';

interface GitHubAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name: string;
  html_url: string;
  draft?: boolean;
  assets?: GitHubAsset[];
}

export interface ReleaseCheckResult {
  tagName: string;
  hasUpdate: boolean;
  apkUrl: string | null;
  releaseUrl: string;
}

function parseSemver(tag: string): [number, number, number] {
  const clean = tag.trim().replace(/^v/i, '').split('-')[0] ?? '';
  const parts = clean.split('.').map((n) => Number.parseInt(n, 10) || 0);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

export function isNewerVersion(latestTag: string, currentVersion: string): boolean {
  const [lMaj, lMin, lPat] = parseSemver(latestTag);
  const [cMaj, cMin, cPat] = parseSemver(currentVersion);
  if (lMaj !== cMaj) return lMaj > cMaj;
  if (lMin !== cMin) return lMin > cMin;
  return lPat > cPat;
}

export async function checkLatestRelease(currentVersion: string): Promise<ReleaseCheckResult> {
  const response = await fetch(RELEASES_API_URL, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}`);
  }
  const releases = (await response.json()) as GitHubRelease[];
  const published = (Array.isArray(releases) ? releases : []).filter((r) => !r.draft);
  const withApk = published.find((r) =>
    r.assets?.some((a) => a.name.toLowerCase().endsWith('.apk'))
  );
  const target = withApk ?? published[0];
  if (!target) {
    return {
      tagName: `v${currentVersion}`,
      hasUpdate: false,
      apkUrl: null,
      releaseUrl: RELEASES_URL,
    };
  }
  const apk = target.assets?.find((a) => a.name.toLowerCase().endsWith('.apk')) ?? null;
  return {
    tagName: target.tag_name,
    hasUpdate: isNewerVersion(target.tag_name, currentVersion),
    apkUrl: apk?.browser_download_url ?? null,
    releaseUrl: target.html_url || RELEASES_URL,
  };
}

export function ChangeUsernameModal({
  visible,
  currentUsername,
  onClose,
}: {
  visible: boolean;
  currentUsername: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [draft, setDraft] = useState<string | null>(null);
  const username = draft ?? currentUsername;
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function resetAndClose() {
    setDraft(null);
    setErrorMsg(null);
    onClose();
  }

  async function handleSubmit() {
    const value = username.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(value)) {
      setErrorMsg(t('alerts.messages.nameRules'));
      return;
    }
    if (value === currentUsername.trim().toLowerCase()) {
      resetAndClose();
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      await dispatch(changeUsername(value));
      Alert.alert('', t('profile.usernameUpdated'));
      resetAndClose();
    } catch (err) {
      setErrorMsg(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdropTouch} onPress={resetAndClose}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{t('profile.changeUsername')}</Text>
              <Pressable onPress={resetAndClose} hitSlop={10}>
                <Ionicons name="close" size={22} color={palette.muted} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.body}>
                <Field
                  label={t('profile.usernameLabel')}
                  value={username}
                  onChangeText={setDraft}
                  placeholder={t('profile.usernamePlaceholder')}
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

                <Action
                  title={t('profile.saveUsername')}
                  icon="checkmark-circle-outline"
                  busy={saving}
                  onPress={handleSubmit}
                />
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ChangePasswordModal({
  visible,
  email,
  onClose,
}: {
  visible: boolean;
  email: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function resetAndClose() {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMsg(null);
    onClose();
  }

  async function handleSubmit() {
    if (!oldPassword) {
      setErrorMsg(t('profile.oldPasswordRequired'));
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg(t('profile.passwordTooShort'));
      return;
    }
    if (newPassword === oldPassword) {
      setErrorMsg(t('profile.samePassword'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t('profile.passwordMismatch'));
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: oldPassword,
      });
      if (signInError) {
        if (signInError.message.toLowerCase().includes('invalid login credentials')) {
          setErrorMsg(t('profile.wrongOldPassword'));
          return;
        }
        throw signInError;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw updateError;

      Alert.alert('', t('profile.passwordChanged'));
      resetAndClose();
    } catch (err) {
      setErrorMsg(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdropTouch} onPress={resetAndClose}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>{t('profile.changePassword')}</Text>
              <Pressable onPress={resetAndClose} hitSlop={10}>
                <Ionicons name="close" size={22} color={palette.muted} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.body}>
                <Field
                  label={t('profile.oldPasswordLabel')}
                  value={oldPassword}
                  onChangeText={setOldPassword}
                  placeholder={t('profile.oldPasswordPlaceholder')}
                  secureTextEntry
                  autoCapitalize="none"
                />
                <Field
                  label={t('profile.newPasswordLabel')}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder={t('profile.newPasswordPlaceholder')}
                  secureTextEntry
                  autoCapitalize="none"
                />
                <Field
                  label={t('profile.confirmPasswordLabel')}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t('profile.confirmPasswordPlaceholder')}
                  secureTextEntry
                  autoCapitalize="none"
                />

                {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

                <Action
                  title={t('profile.confirmChangePassword')}
                  icon="checkmark-circle-outline"
                  busy={saving}
                  onPress={handleSubmit}
                />
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  backdropTouch: {
    flex: 1,
    backgroundColor: 'rgba(6, 4, 12, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#140e24',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: '88%',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800',
  },
  body: {
    gap: 12,
    paddingBottom: 8,
  },
  errorText: {
    color: palette.gold,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
