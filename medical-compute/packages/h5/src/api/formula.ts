import request from './index';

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

export interface PublishedFormulaListResponse {
  data: FormulaItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function getPublishedFormulas(
  categoryId?: string,
  keyword?: string,
  page?: number,
  pageSize?: number,
): Promise<PublishedFormulaListResponse> {
  return request.get('/formulas/published', {
    params: { category_id: categoryId, keyword, page, pageSize },
  });
}

export interface PublishedFormulaDetail {
  formula: FormulaItem;
  config: {
    formula_config_json: Record<string, any> | null;
    display_config_json: Record<string, any> | null;
  } | null;
}

export function getPublishedFormula(id: string): Promise<PublishedFormulaDetail> {
  return request.get(`/formulas/${id}/published`);
}
