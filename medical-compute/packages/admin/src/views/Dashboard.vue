<template>
  <el-container style="height:100vh">
    <el-aside width="220px" style="background:#304156">
      <div class="logo">医学公式平台</div>
      <el-menu background-color="#304156" text-color="#bfcbd9" active-text-color="#409EFF" router>
        <el-menu-item index="/"><el-icon><DataAnalysis /></el-icon>工作台</el-menu-item>
        <el-sub-menu index="content">
          <template #title><el-icon><Folder /></el-icon>内容管理</template>
          <el-menu-item index="/categories">分类管理</el-menu-item>
          <el-menu-item index="/formulas">公式管理</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="/users"><el-icon><User /></el-icon>用户管理</el-menu-item>
        <el-menu-item index="/audit"><el-icon><Document /></el-icon>审计日志</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header>
        <span>工作台</span>
        <div class="header-right">
          <span class="user-info">{{ displayName }}</span>
          <el-button @click="handleLogout">退出</el-button>
        </div>
      </el-header>
      <el-main><router-view /></el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();

const displayName = computed(() => {
  return authStore.user?.real_name || authStore.user?.username || '管理员';
});

onMounted(async () => {
  if (!authStore.user) {
    try {
      await authStore.fetchProfile();
    } catch {
      // If profile fetch fails, the user info will fall through to defaults
    }
  }
});

function handleLogout() {
  authStore.logout();
}
</script>

<style scoped>
.logo { color:#fff; text-align:center; padding:16px; font-size:18px; font-weight:bold; }
.el-header {
  display:flex;
  justify-content:space-between;
  align-items:center;
  border-bottom:1px solid #e6e6e6;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user-info {
  color: #606266;
  font-size: 14px;
}
</style>
