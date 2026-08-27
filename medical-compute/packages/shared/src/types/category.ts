export interface ICategory {
  category_id: string;
  tenant_id: string;
  category_name: string;
  icon: string | null;
  sort_no: number;
  status: number; // 0=active, 1=inactive
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}
