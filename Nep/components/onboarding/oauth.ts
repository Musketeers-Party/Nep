import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '~/utils/supabase';

const redirectTo = 'nep://welcome';

export async function exchangeOAuthCallback(url: string | null) {
  if (!url || (url !== redirectTo && !url.startsWith(`${redirectTo}?`))) return;
  const params = Linking.parse(url).queryParams;
  if (typeof params?.error_description === 'string') throw new Error(params.error_description);
  if (typeof params?.code !== 'string') throw new Error('Không nhận được mã đăng nhập Google.');
  const { error } = await supabase.auth.exchangeCodeForSession(params.code);
  if (error) throw error;
}

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data.url) throw new Error('Không thể mở đăng nhập Google.');
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === 'success') await exchangeOAuthCallback(result.url);
}
