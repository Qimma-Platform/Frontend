import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { isTokenExpired, clearUserSession } from '../auth.guard';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  let authReq = req;

  // Attach token if valid and not already attached
  if (token && !isTokenExpired(token) && !req.headers.has('Authorization')) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        const role = typeof window !== 'undefined' ? localStorage.getItem('userRole') : null;
        const roleStr = String(role || '').toLowerCase();
        const currentUrl = router.url || '';

        clearUserSession();

        // Only redirect to admin-portal if user was an admin AND on an admin route
        if ((roleStr === '2' || roleStr === 'admin') && currentUrl.includes('admin')) {
          router.navigate(['/admin-portal/login'], { replaceUrl: true });
        } else {
          // Students and Teachers ALWAYS return to the student/teacher login page (/login)
          router.navigate(['/login'], { replaceUrl: true });
        }
      }
      return throwError(() => err);
    })
  );
};
