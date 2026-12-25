import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { FormScrollView } from '~/components/FormScrollView';

export const palette = {
  bg: '#0b0714',
  panel: '#161025',
  panelElevated: '#1b142d',
  border: '#2c2244',
  text: '#ffffff',
  muted: '#9f93b6',
  subtle: '#74688c',
  pink: '#f54ca8',
  pinkText: '#ee5ba6',
  purple: '#9b6bff',
  blue: '#4d7cff',
  cyan: '#33d1eb',
  gold: '#f7ca45',
};

export const typography = StyleSheet.create({
  title: {
    color: palette.text,
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 32,
    letterSpacing: -0.3,
  },
  body: { color: palette.muted, fontSize: 14.5, lineHeight: 22 },
  center: { textAlign: 'center' },
  label: { color: '#d7cde8', fontSize: 13.5, fontWeight: '600' },
});

export function CrownIcon({ size = 15, color = '#2c1d08' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 17L2.5 8L7.5 11.5L12 5.5L16.5 11.5L21.5 8L20 17H4Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path d="M5 19.5H19" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function AmbientGlow({
  color = '#a83696',
  secondaryColor = '#5b3cc4',
  cy = '34%',
  opacity = 0.28,
}: {
  color?: string;
  secondaryColor?: string;
  cy?: string;
  opacity?: number;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="glowPrimary" cx="50%" cy={cy} rx="62%" ry="34%">
            <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
            <Stop offset="55%" stopColor={secondaryColor} stopOpacity={opacity * 0.45} />
            <Stop offset="100%" stopColor={palette.bg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glowPrimary)" />
      </Svg>
    </View>
  );
}

export function Page({
  children,
  header,
  footer,
  alignCenter,
  backdrop,
}: {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  alignCenter?: boolean;
  backdrop?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      {backdrop ?? <AmbientGlow />}
      <KeyboardAvoidingView behavior="padding" style={styles.keyboard}>
        <FormScrollView contentContainerStyle={styles.scroll}>
          <View style={[styles.page, alignCenter && styles.center]}>
            {header}
            <View style={[styles.content, alignCenter && styles.centerContent]}>{children}</View>
            {footer && <View style={styles.footer}>{footer}</View>}
          </View>
        </FormScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function BackButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.back')}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.backButton, (pressed || disabled) && styles.dim]}>
      <Ionicons name="chevron-back" size={18} color="#e8dff5" />
    </Pressable>
  );
}

export function Action({
  title,
  onPress,
  kind = 'primary',
  icon,
  disabled,
  busy,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'link';
  icon?: ComponentProps<typeof Ionicons>['name'];
  disabled?: boolean;
  busy?: boolean;
}) {
  const primary = kind === 'primary';
  const link = kind === 'link';
  const inner = busy ? (
    <ActivityIndicator color={palette.text} />
  ) : (
    <>
      {icon && <Ionicons name={icon} size={18} color={palette.text} />}
      <Text style={[styles.buttonLabel, primary && styles.primaryLabel, link && styles.link]}>
        {title}
      </Text>
    </>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        link ? styles.linkPressable : styles.pressable,
        primary && styles.primaryGlow,
        (pressed || disabled) && styles.dim,
      ]}>
      {primary ? (
        <LinearGradient
          colors={['#f54ca8', '#ae52f3', '#6e6bff']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.button}>
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={[
            link ? styles.linkButton : styles.button,
            kind === 'secondary' && styles.secondary,
          ]}>
          {inner}
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={typography.label}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={palette.subtle}
        style={styles.field}
      />
    </View>
  );
}

export function errorMessage(error: unknown) {
  if (!error || typeof error !== 'object') return 'retry';
  if ('status' in error && error.status === 429) return 'rateLimited';
  if ('name' in error && error.name === 'AuthRetryableFetchError') return 'network';
  switch ('code' in error ? error.code : undefined) {
    case 'NETWORK_ERROR':
      return 'network';
    case 'UNAUTHORIZED':
      return 'sessionExpired';
    case 'invalid_credentials':
      return 'invalidCredentials';
    case 'email_not_confirmed':
      return 'confirmEmail';
    case 'otp_expired':
      return 'expiredCode';
    case 'weak_password':
      return 'weakPassword';
    case 'user_already_exists':
    case 'email_exists':
      return 'existingAccount';
    default:
      return 'retry';
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.bg },
  keyboard: { flex: 1 },
  scroll: { flexGrow: 1 },
  page: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 470,
    alignSelf: 'center',
    justifyContent: 'space-between',
    gap: 20,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  center: { justifyContent: 'center' },
  content: { gap: 12 },
  centerContent: { flex: 1, justifyContent: 'center' },
  footer: { gap: 12 },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.panelElevated,
    borderWidth: 1,
    borderColor: palette.border,
  },
  pressable: {
    width: '100%',
    borderRadius: 999,
  },
  linkPressable: {
    alignSelf: 'center',
  },
  button: {
    width: '100%',
    minHeight: 56,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 17,
  },
  linkButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  primaryGlow: { boxShadow: '0 8px 24px rgba(245, 76, 168, 0.38)' },
  secondary: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.panelElevated,
  },
  dim: { opacity: 0.65 },
  buttonLabel: {
    flexShrink: 1,
    color: palette.text,
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  primaryLabel: {
    textShadowColor: 'rgba(65, 16, 92, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  link: { color: palette.pinkText, fontSize: 14, fontWeight: '600' },
  fieldGroup: { gap: 8 },
  field: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.panel,
    color: palette.text,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
