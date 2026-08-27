import type { Router } from 'vue-router';

const TOKEN_KEY = 'admin_token';

export function registerGuards(router: Router) {
  router.beforeEach((to, _from) => {
    const token = localStorage.getItem(TOKEN_KEY);

    // Non-login routes: redirect to /login if no token
    if (to.name !== 'Login' && !token) {
      return { name: 'Login' };
    }

    // Login route: redirect to / if already logged in
    if (to.name === 'Login' && token) {
      return { name: 'Dashboard' };
    }
  });
}
