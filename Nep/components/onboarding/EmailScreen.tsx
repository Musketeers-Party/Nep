import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { isUsernameAvailable } from '~/services/userService';
import { supabase } from '~/utils/supabase';

import { Action, BackButton, errorMessage, Field, Page, typography } from './UI';

function notifyTaken() {
  Alert.alert('Username đã được sử dụng', 'Vui lòng chọn username khác.');
}

export function EmailScreen() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const address = email.trim().toLowerCase();
    const name = username.trim().toLowerCase();
    if (!address || password.length < 6) {
      Alert.alert('Thiếu thông tin', 'Nhập email và mật khẩu tối thiểu 6 ký tự.');
      return;
    }
    if (!isLogin && !/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(name)) {
      Alert.alert(
        'Username không hợp lệ',
        'Nhập 3–32 ký tự: chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang. Bắt đầu bằng chữ hoặc số.'
      );
      return;
    }
    setBusy(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) throw error;
        return;
      }
      if (!(await isUsernameAvailable(name))) {
        notifyTaken();
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        options: { data: { username: name } },
      });
      if (error?.code === 'over_email_send_rate_limit') {
        Alert.alert(
          'Đã đạt giới hạn gửi email xác nhận',
          'Nếu đã nhận email xác nhận trước đó, hãy dùng liên kết trong email đó. Nếu chưa nhận, vui lòng chờ rồi thử lại.'
        );
        return;
      }
      if (
        error?.status === 500 &&
        (await isUsernameAvailable(name).catch(() => undefined)) === false
      ) {
        notifyTaken();
        return;
      }
      if (error) throw error;
      if (!data.session) {
        if (data.user?.identities?.length === 0) {
          Alert.alert(
            'Không thể gửi email xác nhận mới',
            'Nếu bạn đã có tài khoản, hãy đăng nhập hoặc đặt lại mật khẩu.'
          );
        } else {
          Alert.alert('Kiểm tra email', 'Vui lòng xác nhận email trước khi đăng nhập.');
          setIsLogin(true);
        }
      }
    } catch (error) {
      Alert.alert(isLogin ? 'Đăng nhập thất bại' : 'Đăng ký thất bại', errorMessage(error));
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
        <>
          <Action title={isLogin ? 'Đăng nhập' : 'Đăng ký'} busy={busy} onPress={submit} />
          <Action
            title={isLogin ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
            kind="link"
            disabled={busy}
            onPress={() => setIsLogin(!isLogin)}
          />
        </>
      }>
      <Text accessibilityRole="header" style={typography.title}>
        {isLogin ? 'Đăng nhập bằng email' : 'Tạo tài khoản Nép'}
      </Text>
      {!isLogin && (
        <Field
          label="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={32}
          editable={!busy}
        />
      )}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        editable={!busy}
      />
      <Field
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={isLogin ? 'current-password' : 'new-password'}
        editable={!busy}
      />
    </Page>
  );
}
