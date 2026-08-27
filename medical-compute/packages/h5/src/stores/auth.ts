import { defineStore } from 'pinia';
import { ref } from 'vue';
import { login as loginApi, getProfile as getProfileApi, type UserProfile } from '@/api/auth';

const TOKEN_KEY = 'h5_token';

export const useAuthStore = defineStore('h5-auth', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY) || null);
  const user = ref<UserProfile | null>(null);

  function setToken(newToken: string) {
    token.value = newToken;
    localStorage.setItem(TOKEN_KEY, newToken);
  }

  function clearToken() {
    token.value = null;
    localStorage.removeItem(TOKEN_KEY);
    user.value = null;
  }

  async function login(username: string, password: string) {
    const res = await loginApi(username, password);
    setToken(res.access_token);
    user.value = res.user as UserProfile;
  }

  async function fetchProfile() {
    const profile = await getProfileApi();
    user.value = profile;
  }

  function logout() {
    clearToken();
    window.location.href = '/login';
  }

  return {
    token,
    user,
    login,
    logout,
    fetchProfile,
  };
});
