<template>
  <div class="history-page">
    <van-nav-bar
      title="计算历史"
      left-text="返回"
      left-arrow
      fixed
      placeholder
      @click-left="$router.back()"
    />

    <!-- Pull to refresh + infinite scroll list -->
    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="onLoad"
      >
        <template v-for="group in groupedItems" :key="group.label">
          <div class="date-header">{{ group.label }}</div>
          <van-cell
            v-for="item in group.items"
            :key="item.history_id"
            :title="item.formulaName"
            :value="item.resultPreview"
            is-link
            @click="$router.push(`/formula/${item.formula_id}`)"
          >
            <template #label>
              <div class="cell-label">
                <span class="input-summary">{{ item.inputSummary || '—' }}</span>
                <span class="time-text">{{ formatTime(item.create_time) }}</span>
              </div>
            </template>
          </van-cell>
        </template>
      </van-list>
    </van-pull-refresh>

    <!-- Empty state -->
    <van-empty
      v-if="!loading && !refreshing && items.length === 0"
      image="search"
      description="暂无计算记录"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { getHistory, type CalculationHistoryItem } from '@/api/history';
import { getPublishedFormula } from '@/api/formula';

// ── Types ──────────────────────────────────────────────
interface EnrichedItem extends CalculationHistoryItem {
  formulaName: string;
  inputSummary: string;
  resultPreview: string;
}

interface DateGroup {
  label: string;
  items: EnrichedItem[];
}

interface FormulaMeta {
  name: string;
  labelMap: Map<string, string>;
}

// ── State ──────────────────────────────────────────────
const items = ref<EnrichedItem[]>([]);
const page = ref(1);
const pageSize = 20;
const loading = ref(false);
const finished = ref(false);
const refreshing = ref(false);

// Cache formula metadata to avoid repeated API calls
const formulaCache = new Map<string, FormulaMeta>();

// ── Helpers ────────────────────────────────────────────
function getDateLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart.getTime() - 86400000);
  const itemDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (itemDate.getTime() === todayStart.getTime()) return '今天';
  if (itemDate.getTime() === yesterdayStart.getTime()) return '昨天';

  const M = String(d.getMonth() + 1).padStart(2, '0');
  const D = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() === now.getFullYear()
    ? `${M}-${D}`
    : `${d.getFullYear()}-${M}-${D}`;
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function summarizeInputs(
  inputData: Record<string, unknown> | null,
  labelMap: Map<string, string>,
): string {
  if (!inputData) return '';
  return Object.entries(inputData)
    .slice(0, 3)
    .map(([k, v]) => `${labelMap.get(k) || k}: ${v}`)
    .join('，');
}

function summarizeResult(
  outputData: Record<string, unknown> | null,
): string {
  if (!outputData) return '';
  const entries = Object.entries(outputData);
  if (entries.length === 0) return '';
  const [key, result] = entries[0];
  if (result && typeof result === 'object' && result !== null && 'label' in result) {
    const obj = result as Record<string, unknown>;
    const val =
      typeof obj.value === 'number'
        ? parseFloat(Number(obj.value).toFixed(2)).toString()
        : String(obj.value ?? '');
    return `${obj.label}: ${val}`;
  }
  return `${key}: ${result}`;
}

// ── Formula metadata fetcher ───────────────────────────
async function fetchFormulaMeta(formulaId: string): Promise<FormulaMeta> {
  const cached = formulaCache.get(formulaId);
  if (cached) return cached;

  try {
    const f = await getPublishedFormula(formulaId);
    const labelMap = new Map<string, string>();
    const config = f.config?.formula_config_json as Record<string, unknown> | null;
    const inputs = config?.inputs as Array<{ key: string; label: string }> | undefined;
    if (inputs) {
      for (const inp of inputs) {
        labelMap.set(inp.key, inp.label);
      }
    }
    const meta: FormulaMeta = { name: f.formula.formula_name, labelMap };
    formulaCache.set(formulaId, meta);
    return meta;
  } catch {
    const fallback: FormulaMeta = {
      name: formulaId.slice(0, 8),
      labelMap: new Map(),
    };
    formulaCache.set(formulaId, fallback);
    return fallback;
  }
}

async function enrichItems(
  raw: CalculationHistoryItem[],
): Promise<EnrichedItem[]> {
  const result: EnrichedItem[] = [];
  for (const item of raw) {
    const meta = await fetchFormulaMeta(item.formula_id);
    result.push({
      ...item,
      formulaName: meta.name,
      inputSummary: summarizeInputs(
        item.input_data_json as Record<string, unknown> | null,
        meta.labelMap,
      ),
      resultPreview: summarizeResult(
        item.output_data_json as Record<string, unknown> | null,
      ),
    });
  }
  return result;
}

// ── Data loading ───────────────────────────────────────
async function loadNextPage() {
  loading.value = true;
  try {
    const res = await getHistory(page.value, pageSize);
    if (res.data.length === 0) {
      finished.value = true;
      return;
    }
    const enriched = await enrichItems(res.data);
    items.value = [...items.value, ...enriched];
    page.value++;
    finished.value = page.value > res.totalPages;
  } catch {
    finished.value = true;
  } finally {
    loading.value = false;
  }
}

async function loadFirstPage() {
  loading.value = true;
  try {
    const res = await getHistory(1, pageSize);
    if (res.data.length === 0) {
      finished.value = true;
      return;
    }
    const enriched = await enrichItems(res.data);
    items.value = enriched;
    page.value = 2;
    finished.value = page.value > res.totalPages;
  } catch {
    finished.value = true;
  } finally {
    loading.value = false;
  }
}

// ── Computed: group by date ────────────────────────────
const groupedItems = computed<DateGroup[]>(() => {
  const map = new Map<string, EnrichedItem[]>();
  for (const item of items.value) {
    const label = getDateLabel(item.create_time);
    const group = map.get(label);
    if (group) {
      group.push(item);
    } else {
      map.set(label, [item]);
    }
  }
  return [...map.entries()].map(([label, list]) => ({ label, items: list }));
});

// ── Event handlers ─────────────────────────────────────
/** Called by van-list on mount and when scrolling to bottom */
async function onLoad() {
  await loadNextPage();
}

/** Called by van-pull-refresh when user pulls down */
async function onRefresh() {
  items.value = [];
  page.value = 1;
  finished.value = false;
  loading.value = false;
  await loadFirstPage();
  refreshing.value = false;
}
</script>

<style scoped>
.history-page {
  min-height: 100vh;
  background: var(--van-background-2);
}

/* ── Date group header ── */
.date-header {
  padding: 0.875rem 1rem 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--van-text-color-weak);
  background: var(--van-background-2);
}

/* ── Cell overrides ── */
:deep(.van-cell__title) {
  flex: 1;
  min-width: 0;
}

:deep(.van-cell__value) {
  flex-shrink: 0;
  margin-left: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--van-primary-color);
  text-align: right;
}

:deep(.van-cell__label) {
  overflow: visible;
}

/* ── Label row: input summary + time ── */
.cell-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.input-summary {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--van-text-color-weak);
  font-size: 0.8125rem;
}

.time-text {
  flex-shrink: 0;
  margin-left: 0.5rem;
  font-size: 0.6875rem;
  color: var(--van-gray-5);
  white-space: nowrap;
}
</style>
