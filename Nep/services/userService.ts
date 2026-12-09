import { apiRequest } from '../utils/api';

export type UserProfile = {
  id: string;
  anonymous: boolean;
  role?: string;
  username?: string;
  email?: string;
  avatar_url?: string;
};

// Lấy thông tin user hiện tại
export async function getMyProfile() {
  return apiRequest<UserProfile>('/v1/users/me', {
    method: 'GET',
  });
}

export async function isUsernameAvailable(username: string) {
  const available = await apiRequest<boolean>(
    `/v1/users/username-availability?username=${encodeURIComponent(username)}`,
    { authenticated: false }
  );
  if (typeof available !== 'boolean') {
    throw new Error('Không thể kiểm tra username. Vui lòng thử lại.');
  }
  return available;
}

// Cập nhật display username cho tài khoản Supabase
export async function updateUsername(username: string) {
  return apiRequest<UserProfile>('/v1/users/me', {
    method: 'PATCH',
    json: { username: username.trim() },
  });
}
