export const FORMULA_STATUS = {
  DRAFT: 0,
  PENDING_REVIEW: 1,
  PUBLISHED: 2,
  OFFLINE: 3,
} as const;

export const USER_TYPE = {
  DOCTOR: 0,
  NURSE: 1,
  CONTENT_EDITOR: 2,
  CONTENT_ADMIN: 3,
  SUPER_ADMIN: 4,
  AUDITOR: 5,
} as const;

export const ROLE_CODE = {
  SUPER_ADMIN: 'super_admin',
  CONTENT_ADMIN: 'content_admin',
  CONTENT_EDITOR: 'content_editor',
  AUDITOR: 'auditor',
  DOCTOR: 'doctor',
} as const;

export const OPERATION_TYPE = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  PUBLISH: 'PUBLISH',
  SUBMIT_REVIEW: 'SUBMIT_REVIEW',
  LOGIN: 'LOGIN',
  EXPORT: 'EXPORT',
} as const;

export const TARGET_TYPE = {
  CATEGORY: 'CATEGORY',
  FORMULA: 'FORMULA',
  VERSION: 'VERSION',
  USER: 'USER',
  ROLE: 'ROLE',
} as const;

export const ROLES_KEY = 'roles';
