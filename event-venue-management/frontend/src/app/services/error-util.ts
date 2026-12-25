import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorResponse } from '../models/models';

export function extractApiError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const payload = err.error as ApiErrorResponse | string | null;
    if (payload && typeof payload === 'object') {
      if (payload.message) {
        return payload.message;
      }
      if (payload.fieldErrors) {
        return Object.values(payload.fieldErrors).join('; ');
      }
    }
    if (typeof payload === 'string' && payload.trim().length > 0 && payload.length < 300) {
      return payload;
    }
    if (err.status === 0) {
      return 'Unable to reach the backend server. Ensure Spring Boot is running on port 8080.';
    }
    return `Request failed (${err.status}: ${err.statusText || 'Error'})`;
  }
  return 'An unexpected error occurred.';
}
