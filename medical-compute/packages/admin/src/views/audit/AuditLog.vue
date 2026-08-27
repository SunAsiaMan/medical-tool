<template>
  <div class="audit-log">
    <div class="page-header">
      <h3>审计日志</h3>
    </div>

    <!-- Filters -->
    <div class="filter-bar">
      <el-select
        v-model="filterOperationType"
        placeholder="操作类型"
        clearable
        style="width: 160px"
        @change="handleSearch"
      >
        <el-option
          v-for="opt in operationTypeOptions"
          :key="opt.value"
          :label="opt.label"
          :value="opt.value"
        />
      </el-select>
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        style="width: 260px; margin-left: 12px"
        @change="handleDateChange"
      />
      <el-button style="margin-left: 8px" @click="handleSearch">查询</el-button>
    </div>

    <el-table :data="list" v-loading="loading" border stripe style="width:100%">
      <el-table-column label="操作时间" width="180" align="center">
        <template #default="{ row }">
          {{ formatTime(row.create_time) }}
        </template>
      </el-table-column>
      <el-table-column prop="operator_name" label="操作人" min-width="100" />
      <el-table-column label="操作类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small">{{ operationTypeLabel(row.operation_type) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="对象类型" width="120" align="center">
        <template #default="{ row }">
          {{ targetTypeLabel(row.target_type) }}
        </template>
      </el-table-column>
      <el-table-column prop="target_name" label="对象名称" min-width="140">
        <template #default="{ row }">
          {{ row.target_name || '—' }}
        </template>
      </el-table-column>
      <el-table-column prop="ip_address" label="IP" width="140" align="center">
        <template #default="{ row }">
          {{ row.ip_address || '—' }}
        </template>
      </el-table-column>
      <el-table-column label="结果" width="80" align="center">
        <template #default="{ row }">
          <el-tag :type="row.result === 1 ? 'success' : 'danger'" size="small">
            {{ row.result === 1 ? '成功' : '失败' }}
          </el-tag>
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
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { getAuditLogs } from '@/api/audit';
import type { AuditLogItem } from '@/api/audit';

// ── Operation type mapping ──

const operationTypeOptions = [
  { value: 'create', label: '创建' },
  { value: 'update', label: '更新' },
  { value: 'delete', label: '删除' },
  { value: 'publish', label: '发布' },
  { value: 'offline', label: '下线' },
  { value: 'login', label: '登录' },
  { value: 'submit_review', label: '提交审核' },
];

const operationTypeLabelMap: Record<string, string> = {};
operationTypeOptions.forEach((opt) => {
  operationTypeLabelMap[opt.value] = opt.label;
});

function operationTypeLabel(type: string): string {
  return operationTypeLabelMap[type] ?? type;
}

const targetTypeLabelMap: Record<string, string> = {
  formula: '公式',
  category: '分类',
  user: '用户',
};

function targetTypeLabel(type: string): string {
  return targetTypeLabelMap[type] ?? type;
}

// ── Data ──

const list = ref<AuditLogItem[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);

const filterOperationType = ref<string | undefined>(undefined);
const dateRange = ref<[string, string] | null>(null);

// ── Methods ──

async function fetchList() {
  loading.value = true;
  try {
    const params: Record<string, any> = {
      page: page.value,
      pageSize: pageSize.value,
    };
    if (filterOperationType.value) {
      params.operation_type = filterOperationType.value;
    }
    if (dateRange.value) {
      params.start_time = dateRange.value[0];
      params.end_time = dateRange.value[1];
    }
    const res = await getAuditLogs(params);
    list.value = res.data;
    total.value = res.total;
  } catch {
    // Endpoint doesn't exist until Task 26, handle gracefully
    list.value = [];
    total.value = 0;
    ElMessage.warning('审计日志接口暂未开通');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  page.value = 1;
  fetchList();
}

function handleDateChange() {
  handleSearch();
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

// ── Lifecycle ──

onMounted(() => {
  fetchList();
});
</script>

<style scoped>
.audit-log {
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
  align-items: center;
  margin-bottom: 16px;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
