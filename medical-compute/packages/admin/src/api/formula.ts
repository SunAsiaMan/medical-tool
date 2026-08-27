import request from './request';

// ── Types ──

export interface FormulaItem {
  formula_id: string;
  category_id: string;
  formula_name: string;
  description: string | null;
  icon: string | null;
  reference_text: string | null;
  status: number;
  published_version_id: string | null;
  formula_config_json: Record<string, any> | null;
  display_config_json: Record<string, any> | null;
  create_time: string;
  update_time: string;
  create_by: string;
  tenant_id: string;
}

export interface FormulaListResponse {
  data: FormulaItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface FormulaVersionItem {
  version_id: string;
  formula_id: string;
  version_no: number;
  formula_config_json: Record<string, any>;
  display_config_json: Record<string, any> | null;
  change_description: string | null;
  create_time: string;
  create_by: string | null;
}

export interface CreateFormulaData {
  category_id: string;
  formula_name: string;
  description?: string;
  icon?: string;
  reference_text?: string;
  formula_config_json?: Record<string, any>;
  display_config_json?: Record<string, any>;
}

export interface UpdateFormulaData {
  category_id?: string;
  formula_name?: string;
  description?: string;
  icon?: string;
  reference_text?: string;
  formula_config_json?: Record<string, any>;
  display_config_json?: Record<string, any>;
  status?: number;
}

export interface SaveVersionData {
  formula_config_json: Record<string, any>;
  display_config_json?: Record<string, any>;
  change_description: string;
}

export interface FormulaQueryParams {
  category_id?: string;
  status?: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

// ── API Functions ──

export function getFormulas(params?: FormulaQueryParams): Promise<FormulaListResponse> {
  return request.get('/formulas', { params });
}

export function getFormula(id: string): Promise<FormulaItem> {
  return request.get(`/formulas/${id}`);
}

export function createFormula(data: CreateFormulaData): Promise<FormulaItem> {
  return request.post('/formulas', data);
}

export function updateFormula(id: string, data: UpdateFormulaData): Promise<FormulaItem> {
  return request.put(`/formulas/${id}`, data);
}

export function deleteFormula(id: string): Promise<void> {
  return request.delete(`/formulas/${id}`);
}

export function saveVersion(id: string, data: SaveVersionData): Promise<FormulaVersionItem> {
  return request.post(`/formulas/${id}/versions`, data);
}

export function submitReview(id: string): Promise<any> {
  return request.post(`/formulas/${id}/submit-review`);
}

export function publish(id: string): Promise<any> {
  return request.post(`/formulas/${id}/publish`);
}

export function offline(id: string): Promise<any> {
  return request.post(`/formulas/${id}/offline`);
}

export function getVersions(id: string): Promise<FormulaVersionItem[]> {
  return request.get(`/formulas/${id}/versions`);
}
