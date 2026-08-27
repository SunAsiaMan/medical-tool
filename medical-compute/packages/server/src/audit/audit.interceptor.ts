import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';
import { Request } from 'express';
import { AuditService } from './audit.service';

/** Methods that should NOT be audited (read-only / too noisy). */
const SKIP_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/** Sensitive fields to redact from the request body before storing. */
const SENSITIVE_FIELDS = ['password', 'token', 'secret', 'refreshToken', 'accessToken'];

/** Maximum length for stored request params to prevent oversized rows. */
const MAX_PARAMS_LENGTH = 5000;

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const method = (request.method || '').toUpperCase();

    // Skip read-only methods — too noisy
    if (SKIP_METHODS.includes(method)) {
      return next.handle();
    }

    const startTime = Date.now();

    const logData: Partial<import('./audit-operation-log.entity').AuditOperationLog> = {
      log_id: uuidv4(),
      tenant_id:
        (request as any).user?.tenant_id ||
        '00000000-0000-0000-0000-000000000001',
      user_id: (request as any).user?.user_id || null,
      username: (request as any).user?.username || null,
      operation_type: method,
      request_method: method,
      request_url: request.originalUrl || request.url || null,
      request_params: this.sanitizeBody(request.body),
      ip_address: request.ip || (request as any).connection?.remoteAddress || null,
      user_agent: request.headers?.['user-agent'] || null,
      result_status: 0,
    };

    return next.handle().pipe(
      tap(() => {
        logData.execution_time_ms = Date.now() - startTime;
        this.fireAndForget(logData);
      }),
      catchError((error: unknown) => {
        logData.execution_time_ms = Date.now() - startTime;
        logData.result_status = 1;
        logData.error_message =
          error instanceof Error ? error.message : String(error);
        this.fireAndForget(logData);
        return throwError(() => error);
      }),
    );
  }

  /**
   * Sanitize request body: redact sensitive fields, stringify, and
   * truncate to a safe length so the audit row stays manageable.
   */
  private sanitizeBody(body: unknown): string | null {
    if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
      return null;
    }
    try {
      const sanitized: Record<string, unknown> = { ...(body as Record<string, unknown>) };
      for (const field of SENSITIVE_FIELDS) {
        if (field in sanitized) {
          sanitized[field] = '***';
        }
      }
      const str = JSON.stringify(sanitized);
      return str.length > MAX_PARAMS_LENGTH ? str.substring(0, MAX_PARAMS_LENGTH) : str;
    } catch {
      return null;
    }
  }

  /**
   * Persist the audit log entry but never let a logging failure break the
   * actual HTTP response.
   */
  private fireAndForget(data: Partial<import('./audit-operation-log.entity').AuditOperationLog>): void {
    this.auditService.log(data).catch(() => {
      // Intentionally swallow — audit failure must not affect the request
    });
  }
}
