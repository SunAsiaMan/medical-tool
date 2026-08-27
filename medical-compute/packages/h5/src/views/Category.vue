<template>
  <div class="category">
    <van-nav-bar
      title="公式列表"
      left-text="返回"
      left-arrow
      @click-left="$router.back()"
    />
    <van-loading v-if="loading" class="loading" />
    <van-empty
      v-else-if="formulas.length === 0"
      description="暂无公式"
    />
    <van-card
      v-for="f in formulas"
      :key="f.formula_id"
      :title="f.formula_name"
      :desc="f.description || ''"
      :thumb="f.icon || 'https://img.yzcdn.cn/vant/cat.jpeg'"
      @click="$router.push(`/formula/${f.formula_id}`)"
    >
      <template #tag>
        <van-tag type="primary">公式</van-tag>
      </template>
    </van-card>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { getPublishedFormulas, type FormulaItem } from '@/api/formula';

const route = useRoute();
const formulas = ref<FormulaItem[]>([]);
const loading = ref(false);

onMounted(async () => {
  loading.value = true;
  try {
    const res = await getPublishedFormulas(route.params.id as string);
    formulas.value = res.data;
  } finally {
    loading.value = false;
  }
});
</script>
<style scoped>
.loading {
  display: flex;
  justify-content: center;
  padding: 2rem;
}
</style>
