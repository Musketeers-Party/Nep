import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { supabase } from '~/utils/supabase';

import { Action, BackButton, errorMessage, Field, Page, typography } from './UI';

export function PhoneScreen() {
  const router = useRouter();
  const [phone, setPhone] = useState('+84');
  const [sentTo, setSentTo] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const number = phone.replace(/[\s()-]/g, '');
    if (!sentTo && !/^\+[1-9]\d{6,14}$/.test(number)) {
      Alert.alert('Số điện thoại không hợp lệ', 'Nhập cả mã quốc gia, ví dụ +84901234567.');
      return;
    }
    if (sentTo && !/^\d{6}$/.test(otp)) {
      Alert.alert('Mã không hợp lệ', 'Nhập 6 chữ số trong tin nhắn SMS.');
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
      Alert.alert(sentTo ? 'Không xác nhận được mã' : 'Không gửi được SMS', errorMessage(error));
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
        <Action title={sentTo ? 'Xác nhận mã' : 'Gửi mã SMS'} busy={busy} onPress={submit} />
      }>
      <Text accessibilityRole="header" style={typography.title}>
        {sentTo ? 'Nhập mã xác nhận' : 'Tiếp tục bằng số điện thoại'}
      </Text>
      {sentTo ? (
        <>
          <Text style={typography.body}>Nhập mã SMS đã gửi tới {sentTo}.</Text>
          <Field
            label="Mã xác nhận"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            value={otp}
            onChangeText={setOtp}
            maxLength={6}
          />
          <Action
            title="Đổi số hoặc gửi lại mã"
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
          label="Số điện thoại"
          keyboardType="phone-pad"
          autoComplete="tel"
          value={phone}
          onChangeText={setPhone}
        />
      )}
    </Page>
  );
}
