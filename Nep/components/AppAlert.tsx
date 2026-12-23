// Contribution record: ../../AI_ASSISTANCE.md.
import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Action, AmbientGlow, palette, typography } from './onboarding/UI';

const variants = {
  error: { icon: 'alert-circle-outline', color: palette.pink },
  success: { icon: 'checkmark-circle-outline', color: palette.cyan },
  email: { icon: 'mail-outline', color: palette.cyan },
  location: { icon: 'location-outline', color: palette.purple },
} as const;

type Strings = typeof import('~/translation/en.json').alerts;
type AlertOptions = {
  variant?: keyof typeof variants;
  action?: { title: keyof Strings['actions']; onPress: () => void };
};
type AppAlert = AlertOptions & {
  title: keyof Strings['titles'];
  message: keyof Strings['messages'];
};
type ShowAlert = (
  title: AppAlert['title'],
  message: AppAlert['message'],
  options?: AlertOptions
) => void;
const AppAlertContext = createContext<ShowAlert | null>(null);

export function useAppAlert() {
  const showAlert = useContext(AppAlertContext);
  if (!showAlert) throw new Error('AppAlertProvider is required.');
  return showAlert;
}

export function AppAlertProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation('translation', { keyPrefix: 'alerts' });
  const [dialog, setDialog] = useState<AppAlert>();
  const showAlert = useCallback<ShowAlert>((title, message, options) => {
    Keyboard.dismiss();
    setDialog({ title, message, ...options });
  }, []);
  const close = () => setDialog(undefined);
  const { icon, color } = variants[dialog?.variant ?? 'error'];

  return (
    <AppAlertContext.Provider value={showAlert}>
      {children}
      {dialog && (
        <Modal transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
          <SafeAreaView style={styles.overlay}>
            <ScrollView contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled">
              <View style={styles.card} accessibilityViewIsModal>
                <AmbientGlow color={color} cy="18%" opacity={0.2} />
                <View style={[styles.ring, { borderColor: `${color}40` }]} aria-hidden>
                  <View style={[styles.badge, { backgroundColor: `${color}20` }]}>
                    <Ionicons name={icon} color={color} size={34} />
                  </View>
                </View>
                <View accessible accessibilityRole="alert" accessibilityLiveRegion="assertive">
                  <Text style={[typography.title, typography.center, styles.title]}>
                    {t(`titles.${dialog.title}`)}
                  </Text>
                  <Text style={[typography.body, typography.center]}>
                    {t(`messages.${dialog.message}`)}
                  </Text>
                </View>
                {dialog.action && (
                  <Action
                    title={t(`actions.${dialog.action.title}`)}
                    onPress={() => {
                      close();
                      dialog.action?.onPress();
                    }}
                  />
                )}
                <Action
                  title={t('actions.close')}
                  kind={dialog.action ? 'secondary' : 'primary'}
                  onPress={close}
                />
              </View>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </AppAlertContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(6, 4, 12, 0.78)' },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: {
    width: '100%',
    maxWidth: 380,
    padding: 24,
    gap: 16,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.panel,
    overflow: 'hidden',
  },
  ring: { alignSelf: 'center', padding: 7, borderWidth: 1, borderRadius: 40 },
  badge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, lineHeight: 29, marginBottom: 8 },
});
