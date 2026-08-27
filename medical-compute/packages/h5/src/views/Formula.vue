<template>
  <div class="formula-page">
    <van-nav-bar
      title="公式计算"
      left-text="返回"
      left-arrow
      fixed
      placeholder
      @click-left="$router.back()"
    />

    <!-- Loading -->
    <van-loading v-if="loading" class="loading" size="24" vertical>
      加载中...
    </van-loading>

    <!-- Formula Info Header -->
    <template v-if="!loading && formula">
      <div class="formula-header">
        <div class="formula-title">{{ formula.formula_name }}</div>
        <div v-if="formula.description" class="formula-desc">
          {{ formula.description }}
        </div>
        <div
          v-if="formula.reference_text"
          class="formula-reference"
          v-html="formula.reference_text"
        />
      </div>

      <!-- Input Form -->
      <div v-if="config && config.inputs && config.inputs.length > 0" class="input-section">
        <div class="section-title">输入参数</div>

        <!-- Number input -->
        <template v-for="inputDef in config.inputs" :key="inputDef.key">
          <van-field
            v-if="inputDef.type === 'number'"
            v-model="inputValues[inputDef.key]"
            :label="inputDef.label"
            :placeholder="inputDef.placeholder || `请输入${inputDef.label}`"
            :required="inputDef.required"
            type="digit"
            :rules="[{ required: inputDef.required, message: `请输入${inputDef.label}` }]"
            :error="!!validationErrors[inputDef.key]"
            :error-message="validationErrors[inputDef.key]"
          >
            <template v-if="inputDef.unit" #button>
              <span class="unit-label">{{ getDisplayUnit(inputDef.key) || inputDef.unit }}</span>
            </template>
          </van-field>

          <!-- Unit switching for number inputs with unitOptions -->
          <div
            v-if="inputDef.type === 'number' && inputDef.unitOptions && inputDef.unitOptions.length > 1"
            class="unit-switch"
          >
            <span class="unit-switch-label">单位：</span>
            <van-radio-group
              v-model="selectedUnits[inputDef.key]"
              direction="horizontal"
            >
              <van-radio
                v-for="opt in inputDef.unitOptions"
                :key="opt.value"
                :name="opt.value"
              >
                {{ opt.label }}
              </van-radio>
            </van-radio-group>
          </div>

          <!-- Enum input (picker) -->
          <van-field
            v-if="inputDef.type === 'enum'"
            v-model="inputLabels[inputDef.key]"
            is-link
            readonly
            :label="inputDef.label"
            :placeholder="inputDef.placeholder || `请选择${inputDef.label}`"
            :required="inputDef.required"
            :error="!!validationErrors[inputDef.key]"
            :error-message="validationErrors[inputDef.key]"
            @click="openPicker(inputDef)"
          />

          <!-- Boolean input -->
          <div v-if="inputDef.type === 'boolean'" class="boolean-field">
            <span class="boolean-label">
              {{ inputDef.label }}
              <span v-if="inputDef.required" class="required-mark">*</span>
            </span>
            <van-radio-group
              v-model="inputValues[inputDef.key]"
              direction="horizontal"
            >
              <van-radio :name="true">是</van-radio>
              <van-radio :name="false">否</van-radio>
            </van-radio-group>
          </div>
        </template>
      </div>

      <!-- Empty config fallback -->
      <van-empty
        v-if="!loading && formula && (!config || !config.inputs || config.inputs.length === 0)"
        description="该公式暂无输入配置"
      />

      <!-- Calculate Button -->
      <div class="calc-button-wrapper">
        <van-button
          type="primary"
          block
          size="large"
          :loading="calculating"
          :disabled="calculating || !config || !config.inputs || config.inputs.length === 0"
          @click="handleCalculate"
        >
          开始计算
        </van-button>
      </div>

      <!-- Results Area -->
      <div v-if="results && Object.keys(results).length > 0" class="results-section">
        <div class="section-title">计算结果</div>
        <div
          v-for="(result, key) in results"
          :key="key"
          class="result-card"
          :style="{
            backgroundColor: getResultBgColor(result.rangeColor),
            borderLeftColor: result.rangeColor || 'var(--van-primary-color)',
          }"
        >
          <div class="result-label">{{ result.label }}</div>
          <div class="result-value-row">
            <span class="result-value">{{ formatResultValue(result.value) }}</span>
            <span v-if="result.unit" class="result-unit">{{ result.unit }}</span>
          </div>
          <div v-if="result.rangeLabel" class="result-range">
            <van-tag :color="result.rangeColor" text-color="#fff" round>
              {{ result.rangeLabel }}
            </van-tag>
          </div>
          <div v-if="result.interpretation" class="result-interpretation">
            {{ result.interpretation }}
          </div>
        </div>
      </div>

      <!-- No results placeholder -->
      <van-empty
        v-if="!calculating && !Object.keys(results).length && hasCalculated === false"
        description="请填写参数后点击计算"
      />
    </template>

    <!-- Error state -->
    <van-empty
      v-if="!loading && !formula && error"
      :description="error"
    />

    <!-- Enum picker popup -->
    <van-popup v-model:show="pickerVisible" position="bottom" round>
      <van-picker
        :title="pickerTitle"
        :columns="pickerColumns"
        @confirm="onPickerConfirm"
        @cancel="pickerVisible = false"
      />
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { showToast, showFailToast } from 'vant';
import { getPublishedFormula, type FormulaItem } from '@/api/formula';
import { saveCalculation } from '@/api/history';
import {
  evaluateFormula,
  validateInputs,
  type FormulaConfigDef,
  type FormulaInputDef,
  type FormulaResult,
} from '@/utils/formula-runner';

const route = useRoute();
const formula = ref<FormulaItem | null>(null);
const loading = ref(false);
const calculating = ref(false);
const error = ref('');
const hasCalculated = ref(false);

// Parsed config
const config = ref<FormulaConfigDef | null>(null);

// Input state
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const inputValues = reactive<Record<string, any>>({});
const inputLabels = reactive<Record<string, string>>({});
const selectedUnits = reactive<Record<string, string>>({});
const validationErrors = reactive<Record<string, string>>({});

// Results
const results = ref<Record<string, FormulaResult>>({});

// Picker state
const pickerVisible = ref(false);
const pickerTitle = ref('');
const pickerColumns = ref<Array<{ text: string; value: string | number }>>([]);
const currentPickerInput = ref<FormulaInputDef | null>(null);

// Load formula
onMounted(async () => {
  loading.value = true;
  error.value = '';
  try {
    const id = route.params.id as string;
    const response = await getPublishedFormula(id);
	    formula.value = response.formula;

    // Parse the config
    if (response.config?.formula_config_json) {
      config.value = response.config.formula_config_json as unknown as FormulaConfigDef;
      initInputs();
    }
  } catch (e: any) {
    error.value = e?.message || '加载公式失败';
  } finally {
    loading.value = false;
  }
});

function initInputs() {
  if (!config.value?.inputs) return;

  for (const inputDef of config.value.inputs) {
    // Set default values
    if (inputDef.defaultValue !== undefined && inputDef.defaultValue !== null) {
      inputValues[inputDef.key] = inputDef.defaultValue;
    } else if (inputDef.type === 'boolean') {
      inputValues[inputDef.key] = false;
    } else {
      inputValues[inputDef.key] = inputDef.type === 'number' ? '' : '';
    }

    // Set default enum label
    if (inputDef.type === 'enum' && inputDef.options?.length) {
      const defaultOpt = inputDef.options.find(
        (o) => o.value === inputDef.defaultValue,
      );
      if (defaultOpt) {
        inputLabels[inputDef.key] = defaultOpt.label;
      }
      if (!inputValues[inputDef.key] && inputDef.defaultValue !== undefined) {
        inputValues[inputDef.key] = inputDef.defaultValue;
      }
    }

    // Set default unit
    if (inputDef.unitOptions?.length) {
      selectedUnits[inputDef.key] = inputDef.unitOptions[0].value;
    }
  }
}

function getDisplayUnit(inputKey: string): string | undefined {
  const inputDef = config.value?.inputs?.find((i) => i.key === inputKey);
  if (!inputDef) return undefined;
  if (inputDef.unitOptions?.length && selectedUnits[inputKey]) {
    const sel = inputDef.unitOptions.find(
      (o) => o.value === selectedUnits[inputKey],
    );
    return sel?.label || inputDef.unit;
  }
  return inputDef.unit;
}

function getUnitFactor(inputKey: string): number {
  const inputDef = config.value?.inputs?.find((i) => i.key === inputKey);
  if (!inputDef?.unitOptions?.length) return 1;
  if (selectedUnits[inputKey]) {
    const sel = inputDef.unitOptions.find(
      (o) => o.value === selectedUnits[inputKey],
    );
    return sel?.factor ?? 1;
  }
  return 1;
}

function openPicker(inputDef: FormulaInputDef) {
  currentPickerInput.value = inputDef;
  pickerTitle.value = inputDef.label;
  pickerColumns.value =
    inputDef.options?.map((o) => ({
      text: o.label,
      value: o.value,
    })) ?? [];
  pickerVisible.value = true;
}

function onPickerConfirm({ selectedOptions }: { selectedOptions: Array<{ text: string; value: string | number }> }) {
  if (!currentPickerInput.value) return;
  const opt = selectedOptions[0];
  if (opt) {
    inputLabels[currentPickerInput.value.key] = opt.text;
    inputValues[currentPickerInput.value.key] = opt.value;
  }
  pickerVisible.value = false;
  currentPickerInput.value = null;
}

function buildCalculationInputs(): Record<string, unknown> {
  if (!config.value) return {};

  const scopeInputs: Record<string, unknown> = {};

  for (const inputDef of config.value.inputs) {
    let val = inputValues[inputDef.key];

    // Apply unit factor for number inputs
    if (inputDef.type === 'number') {
      const factor = getUnitFactor(inputDef.key);
      const num = Number(val);
      scopeInputs[inputDef.key] = Number.isFinite(num) ? num * factor : 0;
    } else if (inputDef.type === 'boolean') {
      scopeInputs[inputDef.key] = val;
    } else {
      scopeInputs[inputDef.key] = val;
    }
  }

  return scopeInputs;
}

function handleCalculate() {
  if (!config.value) {
    showToast('公式配置不可用');
    return;
  }

  // Validate inputs
  const errors = validateInputs(config.value.inputs, inputValues);
  // Clear previous errors
  Object.keys(validationErrors).forEach((k) => delete validationErrors[k]);
  Object.assign(validationErrors, errors);

  if (Object.keys(errors).length > 0) {
    showFailToast('请检查输入参数');
    return;
  }

  calculating.value = true;

  try {
    const scopeInputs = buildCalculationInputs();
    results.value = evaluateFormula(config.value, scopeInputs);
    hasCalculated.value = true;

    // Save to history
    saveHistory(scopeInputs);
  } catch (e: any) {
    showFailToast(e?.message || '计算失败');
  } finally {
    calculating.value = false;
  }
}

async function saveHistory(scopeInputs: Record<string, unknown>) {
  if (!formula.value) return;

  try {
    await saveCalculation({
      formula_id: formula.value.formula_id,
      input_data_json: scopeInputs,
      output_data_json: results.value,
    });
  } catch {
    // History save is best-effort — don't show errors to user
  }
}

function formatResultValue(value: number): string {
  if (!Number.isFinite(value)) return '0';
  // Show up to 4 decimal places, trim trailing zeros
  return parseFloat(value.toFixed(4)).toString();
}

function getResultBgColor(color?: string): string {
  if (!color) return 'var(--van-background-2)';
  // Convert hex color to light background version
  // Simple approach: use the color at very low opacity
  return `${color}18`;
}

</script>

<style scoped>
.formula-page {
  min-height: 100vh;
  background: var(--van-background-2);
  padding-bottom: env(safe-area-inset-bottom, 1rem);
}

.loading {
  display: flex;
  justify-content: center;
  padding: 4rem 0;
}

/* ---- Formula Header ---- */
.formula-header {
  padding: 1rem 1rem 0.75rem;
  background: var(--van-background);
}

.formula-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--van-text-color);
  margin-bottom: 0.375rem;
}

.formula-desc {
  font-size: 0.875rem;
  color: var(--van-text-color-weak);
  line-height: 1.5;
}

.formula-reference {
  margin-top: 0.5rem;
  padding: 0.5rem 0.625rem;
  background: var(--van-background-2);
  border-radius: 0.375rem;
  font-size: 0.8125rem;
  color: var(--van-text-color-weak);
  line-height: 1.6;
}

/* ---- Section Title ---- */
.section-title {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--van-text-color);
  padding: 1rem 1rem 0.5rem;
}

/* ---- Input Section ---- */
.input-section {
  margin-top: 0.5rem;
  background: var(--van-background);
}

.unit-label {
  font-size: 0.8125rem;
  color: var(--van-text-color-weak);
  padding-left: 0.5rem;
}

.unit-switch {
  display: flex;
  align-items: center;
  padding: 0.5rem 1rem;
  background: var(--van-background);
  border-bottom: 1px solid var(--van-border-color);
}

.unit-switch-label {
  font-size: 0.8125rem;
  color: var(--van-text-color-weak);
  margin-right: 0.75rem;
  flex-shrink: 0;
}

/* ---- Boolean Field ---- */
.boolean-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 1rem;
  background: var(--van-background);
  border-bottom: 1px solid var(--van-border-color);
}

.boolean-label {
  font-size: 0.875rem;
  color: var(--van-text-color);
}

.required-mark {
  color: var(--van-danger-color);
}

/* ---- Calculate Button ---- */
.calc-button-wrapper {
  padding: 1.25rem 1rem;
}

/* ---- Results Section ---- */
.results-section {
  padding: 0 1rem 1.5rem;
}

.result-card {
  border-radius: 0.5rem;
  padding: 1rem;
  margin-bottom: 0.75rem;
  border-left: 4px solid var(--van-primary-color);
  background: var(--van-background);
}

.result-label {
  font-size: 0.8125rem;
  color: var(--van-text-color-weak);
  margin-bottom: 0.25rem;
}

.result-value-row {
  display: flex;
  align-items: baseline;
  gap: 0.25rem;
  margin-bottom: 0.5rem;
}

.result-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--van-text-color);
  line-height: 1.2;
}

.result-unit {
  font-size: 0.875rem;
  color: var(--van-text-color-weak);
}

.result-range {
  margin-bottom: 0.375rem;
}

.result-interpretation {
  font-size: 0.8125rem;
  color: var(--van-text-color-weak);
  line-height: 1.5;
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid var(--van-border-color);
}
</style>
