import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1]));
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now() + 5000;
  } catch {
    return true;
  }
}

export function clearUserSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
  localStorage.removeItem('adminName');
  localStorage.removeItem('userEmail');
}

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token && !isTokenExpired(token)) {
      return true;
    }
    clearUserSession();
  }

  router.navigate(['/login']);
  return false;
};

export const adminGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    const roleStr = String(role || '').toLowerCase();

    if (token && !isTokenExpired(token)) {
      if (roleStr === '2' || roleStr === 'admin') {
        return true;
      }
      
      if (roleStr === '1' || roleStr === 'teacher' || roleStr === 'instructor') {
        router.navigate(['/teacher-dashboard'], { replaceUrl: true });
      } else {
        router.navigate(['/dashboard'], { replaceUrl: true });
      }
      return false;
    }

    clearUserSession();
  }

  router.navigate(['/admin-portal/login'], { replaceUrl: true });
  return false;
};
