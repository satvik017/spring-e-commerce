import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../services/toast.service';

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let message = 'Unable to connect to the Spring Boot server (http://localhost:8080).';

      if (error.status !== 0) {
        if (error.error?.data && typeof error.error.data === 'object') {
          const fieldMessages = Object.values(error.error.data).join('; ');
          message = fieldMessages || error.error?.message || `Error ${error.status}`;
        } else if (error.error?.message) {
          message = error.error.message;
        } else {
          message = error.message || `Request failed with status ${error.status}`;
        }
      }

      toast.error(message);
      return throwError(() => error);
    })
  );
};
