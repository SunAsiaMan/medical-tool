import request from './request';

export interface CategoryItem {
  category_id: string;
  category_name: string;
  icon: string | null;
  sort_no: number;
  status: number;
}

export interface CreateCategoryData {
  category_name: string;
  icon?: string;
  sort_no?: number;
}

export interface UpdateCategoryData {
  category_name?: string;
  icon?: string;
  sort_no?: number;
  status?: number;
}

export function getCategories(): Promise<CategoryItem[]> {
  return request.get('/categories');
}

export function createCategory(data: CreateCategoryData): Promise<CategoryItem> {
  return request.post('/categories', data);
}

export function updateCategory(id: string, data: UpdateCategoryData): Promise<CategoryItem> {
  return request.put(`/categories/${id}`, data);
}

export function deleteCategory(id: string): Promise<void> {
  return request.delete(`/categories/${id}`);
}
