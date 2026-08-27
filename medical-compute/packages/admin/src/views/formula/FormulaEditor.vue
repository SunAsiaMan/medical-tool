<template>
  <div class="formula-editor">
    <div class="page-header">
      <el-button @click="$router.push('/formulas')">
        <el-icon><ArrowLeft /></el-icon>返回列表
      </el-button>
      <h3>{{ isCreate ? '新增公式' : '编辑公式' }}</h3>
      <div></div>
    </div>

    <el-card v-loading="pageLoading" class="editor-card">
      <el-tabs v-model="activeTab" type="border-card">
        <!-- Tab 1: 基本信息 -->
        <el-tab-pane label="基本信息" name="basic">
          <el-form ref="basicFormRef" :model="form" :rules="basicRules" label-width="100px" style="max-width: 600px">
            <el-form-item label="公式名称" prop="formula_name">
              <el-input v-model="form.formula_name" placeholder="请输入公式名称" />
            </el-form-item>
            <el-form-item label="所属分类" prop="category_id">
              <el-select v-model="form.category_id" placeholder="请选择分类" style="width: 100%">
                <el-option
                  v-for="cat in categories"
                  :key="cat.category_id"
                  :label="cat.category_name"
                  :value="cat.category_id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="图标">
              <el-input v-model="form.icon" placeholder="请输入图标标识" />
            </el-form-item>
            <el-form-item label="描述">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="3"
                placeholder="请输入公式描述"
              />
            </el-form-item>
            <el-form-item label="参考文献">
              <el-input
                v-model="form.reference_text"
                type="textarea"
                :rows="3"
                placeholder="请输入参考文献"
              />
            </el-form-item>
            <el-form-item label="状态">
              <el-tag :type="statusTagType(form.status)">
                {{ statusLabel(form.status) }}
              </el-tag>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- Tab 2: 输入定义 -->
        <el-tab-pane label="输入定义" name="inputs">
          <div class="tab-toolbar">
            <span class="tab-label">输入变量配置</span>
            <el-button type="primary" size="small" @click="addInput">+ 添加输入</el-button>
          </div>
          <div v-if="config.inputs.length === 0" class="empty-hint">暂无输入变量，请点击"添加输入"按钮</div>
          <div v-for="(input, idx) in config.inputs" :key="idx" class="input-card">
            <div class="card-header">
              <span>输入 #{{ idx + 1 }}</span>
              <el-button type="danger" size="small" text @click="removeInput(idx)">删除</el-button>
            </div>
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="Key" label-width="60px">
                  <el-input v-model="input.key" placeholder="e.g. age" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="标签" label-width="60px">
                  <el-input v-model="input.label" placeholder="e.g. 年龄" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="类型" label-width="60px">
                  <el-select v-model="input.type" style="width: 100%">
                    <el-option label="数字" value="number" />
                    <el-option label="枚举" value="enum" />
                    <el-option label="字符串" value="string" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="单位" label-width="60px">
                  <el-input v-model="input.unit" placeholder="e.g. 岁" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="必填" label-width="60px">
                  <el-switch v-model="input.required" />
                </el-form-item>
              </el-col>
            </el-row>

            <!-- Number range -->
            <el-row v-if="input.type === 'number'" :gutter="16">
              <el-col :span="8">
                <el-form-item label="最小值" label-width="60px">
                  <el-input-number v-model="input.range.min" :step="1" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="最大值" label-width="60px">
                  <el-input-number v-model="input.range.max" :step="1" />
                </el-form-item>
              </el-col>
            </el-row>

            <!-- Enum options -->
            <div v-if="input.type === 'enum'" class="options-editor">
              <div class="options-label">选项列表：</div>
              <div v-for="(opt, optIdx) in input.options" :key="optIdx" class="option-row">
                <el-input
                  v-model="input.options[optIdx]"
                  placeholder="选项值"
                  style="width: 200px; margin-right: 8px"
                />
                <el-button size="small" type="danger" text @click="removeOption(idx, optIdx)">删除</el-button>
              </div>
              <el-button size="small" style="margin-top: 8px" @click="addOption(idx)">+ 添加选项</el-button>
            </div>
          </div>
        </el-tab-pane>

        <!-- Tab 3: 公式表达式 -->
        <el-tab-pane label="公式表达式" name="expression">
          <div class="tab-toolbar">
            <span class="tab-label">表达式配置</span>
          </div>
          <div class="expression-hint">
            使用 <code>$key</code> 引用输入变量，例如：<code>(140 - $age) * $weight / ($creatinine * 72)</code>
          </div>
          <el-form label-width="100px" style="max-width: 600px">
            <el-form-item label="公式表达式">
              <el-input
                v-model="expressionNode.config.expression"
                type="textarea"
                :rows="4"
                placeholder="请输入公式表达式，例如：(140 - $age) * $weight / ($creatinine * 72)"
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- Tab 4: 输出定义 -->
        <el-tab-pane label="输出定义" name="outputs">
          <div class="tab-toolbar">
            <span class="tab-label">输出变量配置</span>
            <el-button type="primary" size="small" @click="addOutput">+ 添加输出</el-button>
          </div>
          <div v-if="config.outputs.length === 0" class="empty-hint">暂无输出变量，请点击"添加输出"按钮</div>
          <div v-for="(output, idx) in config.outputs" :key="idx" class="output-card">
            <div class="card-header">
              <span>输出 #{{ idx + 1 }}</span>
              <el-button type="danger" size="small" text @click="removeOutput(idx)">删除</el-button>
            </div>
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="Key" label-width="60px">
                  <el-input v-model="output.key" placeholder="e.g. ccr" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="标签" label-width="60px">
                  <el-input v-model="output.label" placeholder="e.g. 肌酐清除率" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="类型" label-width="60px">
                  <el-select v-model="output.type" style="width: 100%">
                    <el-option label="数字" value="number" />
                    <el-option label="字符串" value="string" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="单位" label-width="60px">
                  <el-input v-model="output.unit" placeholder="e.g. mL/min" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="结果解读" label-width="80px">
              <el-input v-model="output.interpretation" type="textarea" :rows="2" placeholder="结果解读说明" />
            </el-form-item>

            <!-- Range table for outputs -->
            <div class="range-table">
              <div class="range-label">参考范围：</div>
              <el-table :data="output.range" border size="small" style="margin-top: 8px">
                <el-table-column label="最小值" width="100">
                  <template #default="{ row: r, $index: ri }">
                    <el-input-number
                      v-model="output.range[ri].min"
                      size="small"
                      :step="0.1"
                      controls-position="right"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="最大值" width="100">
                  <template #default="{ row: r, $index: ri }">
                    <el-input-number
                      v-model="output.range[ri].max"
                      size="small"
                      :step="0.1"
                      controls-position="right"
                    />
                  </template>
                </el-table-column>
                <el-table-column label="标签" min-width="120">
                  <template #default="{ row: r, $index: ri }">
                    <el-input v-model="output.range[ri].label" size="small" placeholder="e.g. 正常" />
                  </template>
                </el-table-column>
                <el-table-column label="颜色" width="100">
                  <template #default="{ row: r, $index: ri }">
                    <el-color-picker v-model="output.range[ri].color" size="small" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="70">
                  <template #default="{ row: r, $index: ri }">
                    <el-button size="small" type="danger" text @click="removeRange(idx, ri)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-button size="small" style="margin-top: 8px" @click="addRange(idx)">+ 添加范围</el-button>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- Footer action bar -->
    <div class="footer-bar">
      <el-button @click="$router.push('/formulas')">取消</el-button>
      <el-button
        v-if="canSaveDraft"
        type="primary"
        :loading="saving"
        @click="handleSaveDraft"
      >
        保存草稿
      </el-button>
      <el-button
        v-if="canSubmitReview"
        type="warning"
        :loading="actionLoading"
        @click="handleSubmitReview"
      >
        提交审核
      </el-button>
      <el-button
        v-if="canPublish"
        type="success"
        :loading="actionLoading"
        @click="handlePublish"
      >
        发布
      </el-button>
      <el-button
        v-if="canOffline"
        type="danger"
        :loading="actionLoading"
        @click="handleOffline"
      >
        下线
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ArrowLeft } from '@element-plus/icons-vue';
import type { FormInstance, FormRules } from 'element-plus';
import {
  getFormula,
  createFormula,
  updateFormula,
  saveVersion,
  submitReview,
  publish,
  offline,
} from '@/api/formula';
import type { FormulaItem } from '@/api/formula';
import { getCategories } from '@/api/category';
import type { CategoryItem } from '@/api/category';

// ── Route ──

const route = useRoute();
const router = useRouter();

const formulaId = computed(() => route.params.id as string | undefined);
const isCreate = computed(() => !formulaId.value);

// ── State ──

const pageLoading = ref(false);
const saving = ref(false);
const actionLoading = ref(false);
const activeTab = ref('basic');
const basicFormRef = ref<FormInstance>();

const categories = ref<CategoryItem[]>([]);

// Basic info form
const form = reactive({
  formula_name: '',
  category_id: '',
  description: '',
  icon: '',
  reference_text: '',
  status: 0,
});

const basicRules: FormRules = {
  formula_name: [{ required: true, message: '请输入公式名称', trigger: 'blur' }],
  category_id: [{ required: true, message: '请选择分类', trigger: 'change' }],
};

// Config structure for tabs 2-4
const config = reactive<{
  inputs: Array<{
    key: string;
    label: string;
    type: string;
    unit: string;
    required: boolean;
    range: { min: number; max: number };
    options: string[];
  }>;
  outputs: Array<{
    key: string;
    label: string;
    type: string;
    unit: string;
    interpretation: string;
    range: Array<{ min: number; max: number; label: string; color: string }>;
  }>;
}>({
  inputs: [],
  outputs: [],
});

const expressionNode = reactive({
  id: 'node_1',
  type: 'operation',
  config: { expression: '' },
  connections: [] as any[],
});

// ── Helpers ──

function defaultInput() {
  return {
    key: '',
    label: '',
    type: 'number',
    unit: '',
    required: false,
    range: { min: 0, max: 0 },
    options: [] as string[],
  };
}

function defaultOutput() {
  return {
    key: '',
    label: '',
    type: 'number',
    unit: '',
    interpretation: '',
    range: [] as Array<{ min: number; max: number; label: string; color: string }>,
  };
}

function defaultRange() {
  return { min: 0, max: 0, label: '', color: '#67c23a' };
}

// ── Status helpers ──

function statusLabel(status: number): string {
  const map: Record<number, string> = { 0: '草稿', 1: '待审核', 2: '已发布', 3: '已下线' };
  return map[status] ?? '未知';
}

function statusTagType(status: number): string {
  const map: Record<number, string> = { 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' };
  return map[status] ?? 'info';
}

// 0=draft 1=pending_review 2=published 3=offline
const canSaveDraft = computed(() => {
  return isCreate.value || form.status === 0 || form.status === 1;
});

const canSubmitReview = computed(() => {
  return !isCreate.value && (form.status === 0 || form.status === 3);
});

const canPublish = computed(() => {
  return !isCreate.value && form.status === 1;
});

const canOffline = computed(() => {
  return !isCreate.value && form.status === 2;
});

// ── Config serialization ──

function buildFormulaConfig(): Record<string, any> {
  return {
    inputs: config.inputs.map((i) => ({
      key: i.key,
      label: i.label,
      type: i.type,
      unit: i.unit || '',
      required: i.required,
      range: i.type === 'number' ? { min: i.range.min, max: i.range.max } : undefined,
      options: i.type === 'enum' ? i.options : [],
    })),
    nodes: [
      {
        id: expressionNode.id,
        type: expressionNode.type,
        config: { expression: expressionNode.config.expression },
        connections: expressionNode.connections,
      },
    ],
    outputs: config.outputs.map((o) => ({
      key: o.key,
      label: o.label,
      type: o.type,
      unit: o.unit || '',
      interpretation: o.interpretation || '',
      range: o.range.map((r) => ({
        min: r.min,
        max: r.max,
        label: r.label,
        color: r.color,
      })),
    })),
  };
}

function parseFormulaConfig(raw: Record<string, any> | null) {
  if (!raw) return;

  // Parse inputs
  if (Array.isArray(raw.inputs)) {
    config.inputs = raw.inputs.map((i: any) => ({
      key: i.key || '',
      label: i.label || '',
      type: i.type || 'number',
      unit: i.unit || '',
      required: !!i.required,
      range: i.range
        ? { min: Number(i.range.min) || 0, max: Number(i.range.max) || 0 }
        : { min: 0, max: 0 },
      options: Array.isArray(i.options) ? [...i.options] : [],
    }));
  }

  // Parse nodes (expression)
  if (Array.isArray(raw.nodes) && raw.nodes.length > 0) {
    const node = raw.nodes[0];
    expressionNode.id = node.id || 'node_1';
    expressionNode.type = node.type || 'operation';
    expressionNode.config.expression = node.config?.expression || '';
    expressionNode.connections = Array.isArray(node.connections) ? node.connections : [];
  }

  // Parse outputs
  if (Array.isArray(raw.outputs)) {
    config.outputs = raw.outputs.map((o: any) => ({
      key: o.key || '',
      label: o.label || '',
      type: o.type || 'number',
      unit: o.unit || '',
      interpretation: o.interpretation || '',
      range: Array.isArray(o.range)
        ? o.range.map((r: any) => ({
            min: Number(r.min) || 0,
            max: Number(r.max) || 0,
            label: r.label || '',
            color: r.color || '#67c23a',
          }))
        : [],
    }));
  }
}

// ── Input operations ──

function addInput() {
  config.inputs.push(defaultInput());
}

function removeInput(idx: number) {
  config.inputs.splice(idx, 1);
}

function addOption(inputIdx: number) {
  config.inputs[inputIdx].options.push('');
}

function removeOption(inputIdx: number, optIdx: number) {
  config.inputs[inputIdx].options.splice(optIdx, 1);
}

// ── Output operations ──

function addOutput() {
  config.outputs.push(defaultOutput());
}

function removeOutput(idx: number) {
  config.outputs.splice(idx, 1);
}

function addRange(outputIdx: number) {
  config.outputs[outputIdx].range.push(defaultRange());
}

function removeRange(outputIdx: number, rangeIdx: number) {
  config.outputs[outputIdx].range.splice(rangeIdx, 1);
}

// ── API actions ──

async function handleSaveDraft() {
  if (isCreate.value) {
    // Validate required fields
    const valid = await basicFormRef.value?.validate().catch(() => false);
    if (!valid) return;
  }

  saving.value = true;
  try {
    const configObj = buildFormulaConfig();

    if (isCreate.value) {
      const created = await createFormula({
        category_id: form.category_id,
        formula_name: form.formula_name,
        description: form.description || undefined,
        icon: form.icon || undefined,
        reference_text: form.reference_text || undefined,
        formula_config_json: configObj,
      });
      ElMessage.success('公式创建成功');
      router.replace(`/formulas/${created.formula_id}/edit`);
    } else {
      // Save version
      await saveVersion(formulaId.value!, {
        formula_config_json: configObj,
        change_description: '更新公式配置',
      });
      // Also update basic info
      await updateFormula(formulaId.value!, {
        category_id: form.category_id,
        formula_name: form.formula_name,
        description: form.description || undefined,
        icon: form.icon || undefined,
        reference_text: form.reference_text || undefined,
      });
      ElMessage.success('草稿已保存');
    }
  } catch {
    ElMessage.error(isCreate.value ? '创建失败' : '保存失败');
  } finally {
    saving.value = false;
  }
}

async function handleSubmitReview() {
  try {
    await ElMessageBox.confirm('确定要提交审核吗？提交后公式状态将变为"待审核"。', '提交确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
  } catch {
    return;
  }

  actionLoading.value = true;
  try {
    await submitReview(formulaId.value!);
    form.status = 1;
    ElMessage.success('已提交审核');
  } catch {
    ElMessage.error('操作失败');
  } finally {
    actionLoading.value = false;
  }
}

async function handlePublish() {
  try {
    await ElMessageBox.confirm('确定要发布此公式吗？', '发布确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
  } catch {
    return;
  }

  actionLoading.value = true;
  try {
    await publish(formulaId.value!);
    form.status = 2;
    ElMessage.success('发布成功');
  } catch {
    ElMessage.error('操作失败');
  } finally {
    actionLoading.value = false;
  }
}

async function handleOffline() {
  try {
    await ElMessageBox.confirm('确定要将此公式下线吗？', '下线确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
  } catch {
    return;
  }

  actionLoading.value = true;
  try {
    await offline(formulaId.value!);
    form.status = 3;
    ElMessage.success('已下线');
  } catch {
    ElMessage.error('操作失败');
  } finally {
    actionLoading.value = false;
  }
}

// ── Load data ──

async function loadCategories() {
  try {
    categories.value = await getCategories();
  } catch {
    // silently fail
  }
}

async function loadFormula() {
  if (isCreate.value) {
    return;
  }

  pageLoading.value = true;
  try {
    const data = await getFormula(formulaId.value!);
    form.formula_name = data.formula_name;
    form.category_id = data.category_id;
    form.description = data.description || '';
    form.icon = data.icon || '';
    form.reference_text = data.reference_text || '';
    form.status = data.status;

    parseFormulaConfig(data.formula_config_json);
  } catch {
    ElMessage.error('加载公式数据失败');
    router.push('/formulas');
  } finally {
    pageLoading.value = false;
  }
}

onMounted(() => {
  loadCategories();
  loadFormula();
});
</script>

<style scoped>
.formula-editor {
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

.editor-card {
  margin-bottom: 16px;
}

.tab-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}

.tab-label {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.empty-hint {
  text-align: center;
  color: #909399;
  padding: 40px 0;
  font-size: 14px;
}

.input-card,
.output-card {
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-weight: 600;
  color: #303133;
}

.options-editor {
  margin-left: 60px;
  margin-bottom: 12px;
}

.options-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
}

.option-row {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}

.expression-hint {
  background: #ecf5ff;
  border: 1px solid #d9ecff;
  border-radius: 4px;
  padding: 10px 14px;
  margin-bottom: 16px;
  font-size: 13px;
  color: #409eff;
  line-height: 1.6;
}

.expression-hint code {
  background: #e6f0fa;
  padding: 1px 5px;
  border-radius: 3px;
  font-family: monospace;
}

.range-table {
  margin-top: 8px;
}

.range-label {
  font-size: 13px;
  color: #606266;
  font-weight: 500;
}

.footer-bar {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px;
  background: #fff;
  border-top: 1px solid #ebeef5;
  position: sticky;
  bottom: 0;
}
</style>
