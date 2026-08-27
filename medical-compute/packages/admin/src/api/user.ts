import request from './request';

// ── Types ──

export interface UserItem {
  user_id: string;
  username: string;
  real_name: string;
  mobile: string | null;
  user_type: number;
  status: number;
  create_time: string;
  update_time: string;
}

export interface UserListResponse {
  data: UserItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateUserData {
  username: string;
  password: string;
  real_name: string;
  user_type: number;
  mobile?: string;
}

export interface UserQueryParams {
  keyword?: string;
  user_type?: number;
  status?: number;
  page?: number;
  pageSize?: number;
}

// ── API Functions ──

export function getUsers(params?: UserQueryParams): Promise<UserListResponse> {
  return request.get('/users', { params });
}

export function createUser(data: CreateUserData): Promise<UserItem> {
  return request.post('/users', data);
}
