import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAppAlert } from '~/components/AppAlert';
import { supabase } from '~/utils/supabase';

import { Action, BackButton, errorMessage, Field, Page, typography } from './UI';

export function PhoneScreen() {
  const { t } = useTranslation();
  const showAlert = useAppAlert();
  const router = useRouter();
  const [phone, setPhone] = useState('+84');
  const [sentTo, setSentTo] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const number = phone.replace(/[\s()-]/g, '');
    if (!sentTo && !/^\+[1-9]\d{6,14}$/.test(number)) {
      showAlert('invalidPhone', 'countryCode');
      return;
    }
    if (sentTo && !/^\d{6}$/.test(otp)) {
      showAlert('invalidCode', 'smsDigits');
      return;
    }
    setBusy(true);
    try {
      if (sentTo) {
        const { error } = await supabase.auth.verifyOtp({ phone: sentTo, token: otp, type: 'sms' });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithOtp({ phone: number });
        if (error) throw error;
        setSentTo(number);
      }
    } catch (error) {
      showAlert(sentTo ? 'verificationFailed' : 'smsFailed', errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      header={
        <View>
          <BackButton onPress={() => router.back()} disabled={busy} />
        </View>
      }
      footer={
        <Action title={sentTo ? t('auth.verify') : t('auth.send')} busy={busy} onPress={submit} />
      }>
      <Text accessibilityRole="header" style={typography.title}>
        {sentTo ? t('auth.enterCode') : t('auth.phoneLogin')}
      </Text>
      {sentTo ? (
        <>
          <Text style={typography.body}>{t('auth.sent', { phone: sentTo })}</Text>
          <Field
            label={t('auth.code')}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            value={otp}
            onChangeText={setOtp}
            maxLength={6}
          />
          <Action
            title={t('auth.resend')}
            kind="link"
            disabled={busy}
            onPress={() => {
              setSentTo('');
              setOtp('');
            }}
          />
        </>
      ) : (
        <Field
          label={t('auth.phone')}
          keyboardType="phone-pad"
          autoComplete="tel"
          value={phone}
          onChangeText={setPhone}
        />
      )}
    </Page>
  );
}
