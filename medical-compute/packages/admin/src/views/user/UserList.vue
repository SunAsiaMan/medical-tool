<template>
  <div class="user-list">
    <div class="page-header">
      <h3>用户管理</h3>
      <el-button type="primary" @click="openCreate">新增用户</el-button>
    </div>

    <el-table :data="list" v-loading="loading" border stripe style="width:100%">
      <el-table-column prop="username" label="用户名" min-width="120" />
      <el-table-column prop="real_name" label="姓名" min-width="100" />
      <el-table-column prop="mobile" label="手机号" min-width="130">
        <template #default="{ row }">
          {{ row.mobile || '—' }}
        </template>
      </el-table-column>
      <el-table-column label="用户类型" min-width="120" align="center">
        <template #default="{ row }">
          <el-tag size="small">{{ userTypeLabel(row.user_type) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 0 ? 'success' : 'danger'" size="small">
            {{ row.status === 0 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="180" align="center">
        <template #default="{ row }">
          {{ formatTime(row.create_time) }}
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

    <!-- Create User Dialog -->
    <el-dialog
      v-model="dialogVisible"
      title="新增用户"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="姓名" prop="real_name">
          <el-input v-model="form.real_name" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="用户类型" prop="user_type">
          <el-select v-model="form.user_type" placeholder="请选择用户类型" style="width:100%">
            <el-option
              v-for="opt in userTypeOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.mobile" placeholder="请输入手机号（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { getUsers, createUser } from '@/api/user';
import type { UserItem, CreateUserData } from '@/api/user';

// ── User type mapping ──

const userTypeOptions = [
  { value: 0, label: '医生' },
  { value: 1, label: '护士' },
  { value: 2, label: '内容编辑' },
  { value: 3, label: '内容管理员' },
  { value: 4, label: '系统管理员' },
  { value: 5, label: '审计人员' },
];

const userTypeLabelMap: Record<number, string> = {};
userTypeOptions.forEach((opt) => {
  userTypeLabelMap[opt.value] = opt.label;
});

function userTypeLabel(type: number): string {
  return userTypeLabelMap[type] ?? String(type);
}

// ── Data ──

const list = ref<UserItem[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);

const dialogVisible = ref(false);
const submitting = ref(false);
const formRef = ref<FormInstance>();

const form = ref<CreateUserData>({
  username: '',
  password: '',
  real_name: '',
  user_type: 0,
  mobile: '',
});

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
  ],
  real_name: [
    { required: true, message: '请输入真实姓名', trigger: 'blur' },
  ],
  user_type: [
    { required: true, message: '请选择用户类型', trigger: 'change' },
  ],
};

// ── Methods ──

async function fetchList() {
  loading.value = true;
  try {
    const res = await getUsers({
      page: page.value,
      pageSize: pageSize.value,
    });
    list.value = res.data;
    total.value = res.total;
  } catch {
    ElMessage.error('加载用户列表失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  form.value = {
    username: '',
    password: '',
    real_name: '',
    user_type: 0,
    mobile: '',
  };
  formRef.value?.clearValidate();
  dialogVisible.value = true;
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    await createUser({
      username: form.value.username,
      password: form.value.password,
      real_name: form.value.real_name,
      user_type: form.value.user_type,
      mobile: form.value.mobile || undefined,
    });
    ElMessage.success('用户创建成功');
    dialogVisible.value = false;
    await fetchList();
  } catch {
    ElMessage.error('创建用户失败');
  } finally {
    submitting.value = false;
  }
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
.user-list {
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

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
