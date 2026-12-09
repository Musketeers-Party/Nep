import { isRunningInExpoGo } from 'expo';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '~/utils/supabase';

const redirectTo = 'nep://welcome';

export async function exchangeOAuthCallback(url: string | null) {
  if (!url) return false;
  const [target, hash] = url.split('#', 2);
  const [path, search] = target.split('?', 2);
  if (path !== redirectTo && path !== `${redirectTo}/`) return false;

  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash);
  const providerError =
    query.get('error_description') ??
    fragment.get('error_description') ??
    query.get('error') ??
    fragment.get('error');
  if (providerError) throw new Error(providerError);
  const code = query.get('code');
  if (!code) return false;
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
  return true;
}

export async function signInWithGoogle() {
  if (isRunningInExpoGo()) {
    throw new Error('Đăng nhập Google cần bản build Android của Nép. Không thể dùng Expo Go.');
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data.url) throw new Error('Không thể mở đăng nhập Google.');
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === 'success' && !(await exchangeOAuthCallback(result.url))) {
    throw new Error('Không nhận được mã đăng nhập Google. Vui lòng thử lại.');
  }
}
