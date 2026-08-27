export interface IUser {
  user_id: string;
  tenant_id: string;
  username: string;
  real_name: string | null;
  mobile: string | null;
  email: string | null;
  user_type: number; // 0=doctor, 1=nurse, 2=content_editor, 3=content_admin, 4=super_admin, 5=auditor
  status: number; // 0=active, 1=disabled
  last_login_time: string | null;
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}

export interface IRole {
  role_id: string;
  tenant_id: string;
  role_name: string;
  role_code: string;
  status: number;
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}
