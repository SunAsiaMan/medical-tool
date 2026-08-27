export interface IAuditOperationLog {
  log_id: string;
  tenant_id: string;
  user_id: string | null;
  username: string | null;
  operation_type: string;
  target_type: string | null;
  target_id: string | null;
  target_name: string | null;
  request_method: string | null;
  request_url: string | null;
  request_params: string | null;
  ip_address: string | null;
  user_agent: string | null;
  execution_time_ms: number | null;
  result_status: number;
  error_message: string | null;
  create_time: string;
}

export interface IDataChange {
  change_id: string;
  log_id: string | null;
  tenant_id: string;
  target_type: string;
  target_id: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  create_time: string;
}
