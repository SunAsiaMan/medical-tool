import request from './index';

export interface CalculationHistoryItem {
  history_id: string;
  user_id: string;
  formula_id: string;
  tenant_id: string;
  input_data_json: object;
  output_data_json: object;
  create_time: string;
}

export interface HistoryListResponse {
  data: CalculationHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SaveCalculationData {
  formula_id: string;
  input_data_json: object;
  output_data_json: object;
}

export function getHistory(
  page?: number,
  pageSize?: number,
): Promise<HistoryListResponse> {
  return request.get('/calculations', { params: { page, pageSize } });
}

export function saveCalculation(
  data: SaveCalculationData,
): Promise<CalculationHistoryItem> {
  return request.post('/calculations', data);
}
