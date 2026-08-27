<template>
  <div class="app-shell">
    <div class="app-content">
      <router-view />
    </div>
    <van-tabbar
      v-model="active"
      :placeholder="false"
      fixed
      :border="true"
      @change="onTabChange"
    >
      <van-tabbar-item icon="home-o" name="home">首页</van-tabbar-item>
      <van-tabbar-item icon="clock-o" name="history">历史</van-tabbar-item>
      <van-tabbar-item icon="user-o" name="me">我的</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();

const tabRouteMap: Record<string, string> = {
  home: '/',
  history: '/history',
  me: '/login',
};

const routeTabMap: Record<string, string> = {
  '/': 'home',
  '/history': 'history',
  '/login': 'me',
};

const active = computed({
  get: () => routeTabMap[route.path] ?? '',
  set: () => {
    // Handled by onTabChange
  },
});

function onTabChange(name: string | number) {
  const path = tabRouteMap[String(name)];
  if (path && path !== route.path) {
    router.push(path);
  }
}
</script>

<style>
/* Ensure the tab bar is elevated above page content */
.app-shell {
  min-height: 100vh;
}

.app-content {
  padding-bottom: 50px; /* van-tabbar height */
}
</style>
