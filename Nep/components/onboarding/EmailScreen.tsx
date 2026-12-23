import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAppAlert } from '~/components/AppAlert';
import { usersApi } from '~/services';
import { supabase } from '~/utils/supabase';

import { Action, BackButton, errorMessage, Field, Page, typography } from './UI';

export function EmailScreen() {
  const { t } = useTranslation();
  const showAlert = useAppAlert();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  function notifyTaken() {
    showAlert('usernameTaken', 'chooseUsername');
  }

  async function submit() {
    const address = email.trim().toLowerCase();
    const name = username.trim().toLowerCase();
    if (!address || password.length < 6) {
      showAlert('missingInfo', 'emailAndPassword');
      return;
    }
    if (!isLogin && !/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(name)) {
      showAlert('invalidUsername', 'nameRules');
      return;
    }
    setBusy(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) throw error;
        return;
      }
      if (!(await usersApi.usernameAvailable(name))) {
        notifyTaken();
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        options: { data: { username: name } },
      });
      if (error?.code === 'over_email_send_rate_limit') {
        showAlert('emailLimit', 'emailLimit');
        return;
      }
      if (
        error?.status === 500 &&
        (await usersApi.usernameAvailable(name).catch(() => undefined)) === false
      ) {
        notifyTaken();
        return;
      }
      if (error) throw error;
      if (!data.session) {
        if (data.user?.identities?.length === 0) {
          showAlert('confirmationFailed', 'existingAccount');
        } else {
          showAlert('checkEmail', 'confirmEmail', { variant: 'email' });
          setIsLogin(true);
        }
      }
    } catch (error) {
      showAlert(isLogin ? 'loginFailed' : 'registrationFailed', errorMessage(error));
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
          <Action
            title={isLogin ? t('auth.login') : t('auth.signup')}
            busy={busy}
            onPress={submit}
          />
          <Action
            title={isLogin ? t('auth.newAccount') : t('auth.hasAccount')}
            kind="link"
            disabled={busy}
            onPress={() => setIsLogin(!isLogin)}
          />
        </>
      }>
      <Text accessibilityRole="header" style={typography.title}>
        {isLogin ? t('auth.emailLogin') : t('auth.create')}
      </Text>
      {!isLogin && (
        <Field
          label={t('auth.username')}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={32}
          editable={!busy}
        />
      )}
      <Field
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        editable={!busy}
      />
      <Field
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={isLogin ? 'current-password' : 'new-password'}
        editable={!busy}
      />
    </Page>
  );
}
