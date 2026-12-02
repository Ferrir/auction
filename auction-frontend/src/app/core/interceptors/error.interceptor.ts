import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { ApiErrorCode } from '../models/api-response.model';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle specific error codes
      const apiError = error.error?.error;
      const errorCode = apiError?.code;

      switch (errorCode) {
        case ApiErrorCode.TokenExpired:
        case ApiErrorCode.TokenInvalid:
        case ApiErrorCode.Unauthorized:
          // Token expired or invalid - try to refresh
          if (req.url.includes('/auth/refresh')) {
            // Refresh also failed - logout
            authService.logout();
          } else {
            // Trigger refresh in background
            authService.refreshToken().subscribe({
              error: () => authService.logout()
            });
          }
          break;

        case ApiErrorCode.Forbidden:
          // User doesn't have permission
          router.navigate(['/forbidden']);
          break;

        case ApiErrorCode.NotFound:
        case ApiErrorCode.AuctionNotFound:
          // Resource not found
          router.navigate(['/not-found']);
          break;

        case ApiErrorCode.RateLimited:
          // Too many requests
          console.warn('Rate limited, please slow down');
          break;

        case ApiErrorCode.ServiceUnavailable:
          // Service unavailable
          console.error('Service temporarily unavailable');
          break;
      }

      // Re-throw error for component handling
      return throwError(() => error);
    })
  );
};