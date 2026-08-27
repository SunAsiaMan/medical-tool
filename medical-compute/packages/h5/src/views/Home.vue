<template>
  <div class="home">
    <van-search v-model="keyword" placeholder="搜索公式分类" shape="round" />
    <van-grid :column-num="3" :border="false">
      <van-grid-item
        v-for="cat in filteredCategories"
        :key="cat.category_id"
        :icon="cat.icon || 'apps-o'"
        :text="cat.category_name"
        @click="$router.push(`/category/${cat.category_id}`)"
      />
    </van-grid>
    <van-empty
      v-if="filteredCategories.length === 0 && !loading"
      description="暂无分类"
    />
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { getCategories, type CategoryItem } from '@/api/category';

const keyword = ref('');
const categories = ref<CategoryItem[]>([]);
const loading = ref(false);

const filteredCategories = computed(() => {
  if (!keyword.value) return categories.value;
  return categories.value.filter((cat) =>
    cat.category_name.includes(keyword.value),
  );
});

onMounted(async () => {
  loading.value = true;
  try {
    categories.value = await getCategories();
  } finally {
    loading.value = false;
  }
});
</script>
