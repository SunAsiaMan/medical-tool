import { createRouter, createWebHistory } from 'vue-router';
import { registerGuards } from './guards';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login.vue'),
    },
    {
      path: '/',
      name: 'Dashboard',
      component: () => import('@/views/Dashboard.vue'),
      redirect: '/categories',
      children: [
        {
          path: 'categories',
          name: 'CategoryList',
          component: () => import('@/views/category/CategoryList.vue'),
        },
        {
          path: 'formulas',
          name: 'FormulaList',
          component: () => import('@/views/formula/FormulaList.vue'),
        },
        {
          path: 'formulas/new',
          name: 'FormulaCreate',
          component: () => import('@/views/formula/FormulaEditor.vue'),
        },
        {
          path: 'formulas/:id/edit',
          name: 'FormulaEdit',
          component: () => import('@/views/formula/FormulaEditor.vue'),
        },
        {
          path: 'users',
          name: 'UserList',
          component: () => import('@/views/user/UserList.vue'),
        },
        {
          path: 'audit',
          name: 'AuditLog',
          component: () => import('@/views/audit/AuditLog.vue'),
        },
      ],
    },
  ],
});

registerGuards(router);

export default router;
