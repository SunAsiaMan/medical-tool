import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'Home', component: () => import('@/views/Home.vue') },
    { path: '/category/:id', name: 'Category', component: () => import('@/views/Category.vue') },
    { path: '/formula/:id', name: 'Formula', component: () => import('@/views/Formula.vue') },
    {
      path: '/history',
      name: 'History',
      component: () => import('@/views/History.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/login', name: 'Login', component: () => import('@/views/Login.vue') },
  ],
});

// Navigation guard: redirect to /login if route requires auth and no token
router.beforeEach((to) => {
  const token = localStorage.getItem('h5_token');
  if (to.meta.requiresAuth && !token) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
});

export default router;
