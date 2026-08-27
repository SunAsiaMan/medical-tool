<template>
  <div class="formula-list">
    <div class="page-header">
      <h3>公式管理</h3>
      <el-button type="primary" @click="$router.push('/formulas/new')">新增公式</el-button>
    </div>

    <!-- Filters -->
    <div class="filter-bar">
      <div class="filter-left">
        <el-input
          v-model="keyword"
          placeholder="搜索公式名称"
          clearable
          style="width: 220px"
          @clear="handleSearch"
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="filterCategoryId"
          placeholder="选择分类"
          clearable
          style="width: 160px; margin-left: 12px"
          @change="handleSearch"
        >
          <el-option
            v-for="cat in categories"
            :key="cat.category_id"
            :label="cat.category_name"
            :value="cat.category_id"
          />
        </el-select>
        <el-button style="margin-left: 8px" @click="handleSearch">搜索</el-button>
      </div>
      <div class="filter-right">
        <div class="status-tabs">
          <el-radio-group v-model="filterStatus" @change="handleSearch">
            <el-radio-button :value="undefined">全部</el-radio-button>
            <el-radio-button :value="0">草稿</el-radio-button>
            <el-radio-button :value="1">待审核</el-radio-button>
            <el-radio-button :value="2">已发布</el-radio-button>
            <el-radio-button :value="3">已下线</el-radio-button>
          </el-radio-group>
        </div>
      </div>
    </div>

    <el-table :data="list" v-loading="loading" border stripe style="width:100%">
      <el-table-column prop="formula_name" label="名称" min-width="180" />
      <el-table-column label="分类" min-width="120">
        <template #default="{ row }">
          {{ categoryMap[row.category_id] || '—' }}
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)" size="small">
            {{ statusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="180" align="center">
        <template #default="{ row }">
          {{ formatTime(row.update_time) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="$router.push(`/formulas/${row.formula_id}/edit`)">编辑</el-button>
          <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrap" v-if="total > 0">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        @current-change="fetchList"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import {
  getFormulas,
  deleteFormula,
} from '@/api/formula';
import type { FormulaItem } from '@/api/formula';
import { getCategories } from '@/api/category';
import type { CategoryItem } from '@/api/category';

// ── Data ──

const list = ref<FormulaItem[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);

const keyword = ref('');
const filterCategoryId = ref<string | undefined>(undefined);
const filterStatus = ref<number | undefined>(undefined);

const categories = ref<CategoryItem[]>([]);

const categoryMap = computed<Record<string, string>>(() => {
  const map: Record<string, string> = {};
  categories.value.forEach((c) => {
    map[c.category_id] = c.category_name;
  });
  return map;
});

// ── Status helpers ──

function statusLabel(status: number): string {
  const map: Record<number, string> = {
    0: '草稿',
    1: '待审核',
    2: '已发布',
    3: '已下线',
  };
  return map[status] ?? '未知';
}

function statusTagType(status: number): string {
  const map: Record<number, string> = {
    0: 'info',
    1: 'warning',
    2: 'success',
    3: 'danger',
  };
  return map[status] ?? 'info';
}

function formatTime(time: string | null): string {
  if (!time) return '—';
  return new Date(time).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ── Methods ──

async function fetchList() {
  loading.value = true;
  try {
    const res = await getFormulas({
      keyword: keyword.value || undefined,
      category_id: filterCategoryId.value,
      status: filterStatus.value,
      page: page.value,
      pageSize: pageSize.value,
    });
    list.value = res.data;
    total.value = res.total;
  } catch {
    ElMessage.error('加载公式列表失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  page.value = 1;
  fetchList();
}

async function handleDelete(row: FormulaItem) {
  try {
    await ElMessageBox.confirm(
      `确定要删除公式「${row.formula_name}」吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      },
    );
  } catch {
    return;
  }

  try {
    await deleteFormula(row.formula_id);
    ElMessage.success('删除成功');
    if (list.value.length === 1 && page.value > 1) {
      page.value--;
    }
    await fetchList();
  } catch {
    ElMessage.error('删除失败');
  }
}

async function loadCategories() {
  try {
    categories.value = await getCategories();
  } catch {
    // silently fail — category names will show as "—"
  }
}

onMounted(() => {
  loadCategories();
  fetchList();
});
</script>

<style scoped>
.formula-list {
  padding: 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.page-header h3 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.filter-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.filter-left {
  display: flex;
  align-items: center;
}

.filter-right {
  display: flex;
  align-items: center;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
