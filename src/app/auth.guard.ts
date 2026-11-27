import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1]));
    if (!payload.exp) return false;
    // Buffer of 5 seconds to prevent race conditions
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

/**
 * Standard guard for Student, Teacher, and common authenticated routes.
 * Always redirects unauthenticated or expired sessions to `/login`.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token && !isTokenExpired(token)) {
      return true;
    }
    // Token is missing or expired -> clean session
    clearUserSession();
  }

  router.navigate(['/login']);
  return false;
};

/**
 * Strict guard specifically for Admin portal and Admin Dashboard.
 * Non-admins (Students, Teachers) are bounced to their respective dashboards.
 * Only genuine, unauthenticated visitors seeking admin access are sent to `/admin-portal/login`.
 */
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
      
      // User is logged in as a Student or Teacher -> protect admin route without sending them to admin login
      if (roleStr === '1' || roleStr === 'teacher' || roleStr === 'instructor') {
        router.navigate(['/teacher-dashboard'], { replaceUrl: true });
      } else {
        router.navigate(['/dashboard'], { replaceUrl: true });
      }
      return false;
    }

    // Token is expired or missing
    clearUserSession();
  }

  router.navigate(['/admin-portal/login'], { replaceUrl: true });
  return false;
};
