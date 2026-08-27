import request from './request';

interface LoginResponse {
  access_token: string;
  user: {
    user_id: string;
    username: string;
    real_name: string | null;
    user_type: number;
  };
}

interface UserProfile {
  user_id: string;
  username: string;
  real_name: string | null;
  mobile: string | null;
  email: string | null;
  user_type: number;
  status: number;
  tenant_id: string;
}

export function login(username: string, password: string): Promise<LoginResponse> {
  return request.post('/auth/login', { username, password });
}

export function getProfile(): Promise<UserProfile> {
  return request.get('/auth/me');
}

export type { LoginResponse, UserProfile };
