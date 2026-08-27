import request from './index';

export interface CategoryItem {
  category_id: string;
  category_name: string;
  icon: string | null;
  sort_no: number;
  status: number;
}

export function getCategories(): Promise<CategoryItem[]> {
  return request.get('/categories');
}
