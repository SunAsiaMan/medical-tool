<template>
  <div class="login-page">
    <van-nav-bar title="登录" left-arrow @click-left="$router.back()" fixed placeholder />
    <div class="login-form">
      <div class="login-logo">
        <van-icon name="first-aid" size="4rem" color="var(--van-primary-color)" />
        <h2>医学公式计算平台</h2>
      </div>
      <van-field
        v-model="username"
        label="用户名"
        placeholder="请输入用户名"
        clearable
        :rules="[{ required: true, message: '请输入用户名' }]"
      />
      <van-field
        v-model="password"
        type="password"
        label="密码"
        placeholder="请输入密码"
        clearable
        :rules="[{ required: true, message: '请输入密码' }]"
      />
      <div class="login-btn-wrapper">
        <van-button type="primary" block :loading="loading" @click="handleLogin">
          登录
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast } from 'vant';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();

const username = ref('');
const password = ref('');
const loading = ref(false);

async function handleLogin() {
  if (!username.value.trim() || !password.value.trim()) {
    showToast('请输入用户名和密码');
    return;
  }
  loading.value = true;
  try {
    await authStore.login(username.value.trim(), password.value);
    showToast('登录成功');
    router.replace('/');
  } catch {
    // Error toast already shown by the response interceptor
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: var(--van-background-2);
}

.login-form {
  padding: 2rem 1.5rem;
}

.login-logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 2.5rem;
}

.login-logo h2 {
  margin-top: 0.75rem;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--van-text-color);
}

.login-btn-wrapper {
  margin-top: 2rem;
}
</style>
