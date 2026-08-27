import request from './request';

// ── Types ──

export interface AuditLogItem {
  operation_id: string;
  operation_type: string;
  target_type: string;
  target_name: string | null;
  target_id: string | null;
  operator_id: string;
  operator_name: string;
  ip_address: string | null;
  result: number;
  detail: string | null;
  create_time: string;
}

export interface AuditLogListResponse {
  data: AuditLogItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuditLogQueryParams {
  operation_type?: string;
  target_type?: string;
  keyword?: string;
  start_time?: string;
  end_time?: string;
  page?: number;
  pageSize?: number;
}

// ── API Functions ──

export function getAuditLogs(
  params?: AuditLogQueryParams,
): Promise<AuditLogListResponse> {
  return request.get('/audit/operations', { params });
}
