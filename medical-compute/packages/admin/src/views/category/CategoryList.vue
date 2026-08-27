<template>
  <div class="category-list">
    <div class="page-header">
      <h3>分类管理</h3>
      <el-button type="primary" @click="openCreate">新增分类</el-button>
    </div>

    <el-table :data="categories" v-loading="loading" border stripe style="width:100%">
      <el-table-column prop="category_name" label="名称" min-width="150" />
      <el-table-column prop="icon" label="图标" width="120">
        <template #default="{ row }">
          <span v-if="row.icon">{{ row.icon }}</span>
          <span v-else style="color:#c0c4cc">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="sort_no" label="排序" width="100" align="center" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
            {{ row.status === 1 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="180" align="center" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑分类' : '新增分类'" width="500px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="名称" prop="category_name">
          <el-input v-model="form.category_name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="图标" prop="icon">
          <el-input v-model="form.icon" placeholder="请输入图标标识" />
        </el-form-item>
        <el-form-item label="排序" prop="sort_no">
          <el-input-number v-model="form.sort_no" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '@/api/category';
import type { CategoryItem, CreateCategoryData, UpdateCategoryData } from '@/api/category';

const categories = ref<CategoryItem[]>([]);
const loading = ref(false);
const dialogVisible = ref(false);
const isEdit = ref(false);
const editingId = ref('');
const submitting = ref(false);
const formRef = ref<FormInstance>();

const form = ref<CreateCategoryData & { status: number }>({
  category_name: '',
  icon: '',
  sort_no: 0,
  status: 1,
});

const rules: FormRules = {
  category_name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
  ],
};

async function fetchCategories() {
  loading.value = true;
  try {
    categories.value = await getCategories();
  } catch {
    ElMessage.error('加载分类列表失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  isEdit.value = false;
  editingId.value = '';
  form.value = {
    category_name: '',
    icon: '',
    sort_no: 0,
    status: 1,
  };
  formRef.value?.clearValidate();
  dialogVisible.value = true;
}

function openEdit(row: CategoryItem) {
  isEdit.value = true;
  editingId.value = row.category_id;
  form.value = {
    category_name: row.category_name,
    icon: row.icon || '',
    sort_no: row.sort_no,
    status: row.status,
  };
  formRef.value?.clearValidate();
  dialogVisible.value = true;
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    if (isEdit.value) {
      const data: UpdateCategoryData = {
        category_name: form.value.category_name,
        icon: form.value.icon,
        sort_no: form.value.sort_no,
        status: form.value.status,
      };
      await updateCategory(editingId.value, data);
      ElMessage.success('更新成功');
    } else {
      await createCategory(form.value);
      ElMessage.success('创建成功');
    }
    dialogVisible.value = false;
    await fetchCategories();
  } catch {
    ElMessage.error(isEdit.value ? '更新失败' : '创建失败');
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(row: CategoryItem) {
  try {
    await ElMessageBox.confirm(
      `确定要删除分类「${row.category_name}」吗？`,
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
    await deleteCategory(row.category_id);
    ElMessage.success('删除成功');
    await fetchCategories();
  } catch {
    ElMessage.error('删除失败');
  }
}

onMounted(() => {
  fetchCategories();
});
</script>

<style scoped>
.category-list {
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
</style>
