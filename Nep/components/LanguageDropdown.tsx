import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocales } from 'expo-localization';
import { changeLanguage } from 'i18next';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppAlert } from '~/components/AppAlert';
import { palette, typography } from '~/components/onboarding/UI';
import { fallbackLng, type LanguageCode } from '~/translation';

const storageKey = 'settings.language';
const options = ['device', 'vi', 'en', 'fr'] as const;
type Preference = LanguageCode | 'device';
const LanguageContext = createContext<{
  preference: Preference;
  setPreference: (value: Preference) => void;
} | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<Preference>();
  const [ready, setReady] = useState(false);
  const device = useLocales()[0].languageCode ?? fallbackLng;
  const language = preference === 'device' ? device : preference;

  useEffect(() => {
    void AsyncStorage.getItem(storageKey)
      .catch(() => null)
      .then((saved) => setPreference(options.find((code) => code === saved) ?? 'device'));
  }, []);

  useEffect(() => {
    if (language) void changeLanguage(language).then(() => setReady(true));
  }, [language]);

  if (!ready || !preference) return null;
  return (
    <LanguageContext.Provider value={{ preference, setPreference }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function LanguageDropdown() {
  const { t } = useTranslation();
  const showAlert = useAppAlert();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const context = useContext(LanguageContext);
  if (!context) throw new Error('LanguageDropdown requires LanguageProvider');
  const { preference, setPreference } = context;
  const labels = { device: t('settings.device'), vi: 'Tiếng Việt', en: 'English', fr: 'Français' };

  async function select(code: Preference) {
    setOpen(false);
    if (code === preference) return;
    setSaving(true);
    try {
      if (code === 'device') await AsyncStorage.removeItem(storageKey);
      else await AsyncStorage.setItem(storageKey, code);
      setPreference(code);
    } catch {
      showAlert('languageFailed', 'retry');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.menu}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('nav.modal')}: ${labels[preference]}`}
        accessibilityState={{ expanded: open, disabled: saving }}
        disabled={saving}
        onPress={() => setOpen(!open)}
        android_ripple={{ color: palette.border }}
        style={styles.row}>
        <Ionicons name="language-outline" size={20} color={palette.pinkText} />
        <View style={styles.label}>
          <Text style={typography.label}>{t('nav.modal')}</Text>
          <Text style={styles.value}>{labels[preference]}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={palette.muted} />
      </Pressable>
      {open &&
        options.map((code) => (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityLabel={labels[code]}
            accessibilityState={{ checked: preference === code }}
            onPress={() => select(code)}
            android_ripple={{ color: palette.border }}
            style={styles.row}>
            <Text style={[styles.value, styles.label]}>{labels[code]}</Text>
            {preference === code && (
              <Ionicons name="checkmark" size={20} color={palette.pinkText} />
            )}
          </Pressable>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  menu: { backgroundColor: palette.panelElevated, borderRadius: 12, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  label: { flex: 1 },
  value: { color: palette.text, flexShrink: 1, fontSize: 14 },
});
