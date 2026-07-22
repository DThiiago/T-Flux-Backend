import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Logger,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { PrismaService } from '../../database/prisma.service';
import { Request, Response } from 'express';
import { ClsService } from 'nestjs-cls';

const MUTATION_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];
const SENSITIVE_KEYS = ['senha', 'password', 'token', 'secret', 'refreshToken'];

function sanitize(body: any): any {
  if (!body || typeof body !== 'object') return body;
  const copy = { ...body };
  for (const key of Object.keys(copy)) {
    if (SENSITIVE_KEYS.includes(key)) {
      copy[key] = '[REDACTED]';
    } else if (typeof copy[key] === 'object') {
      copy[key] = sanitize(copy[key]);
    }
  }
  return copy;
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cls: ClsService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const method = req.method;

    if (!MUTATION_METHODS.includes(method)) return next.handle();

    const url = req.url;
    const rawForwarded = req.headers['x-forwarded-for'];
    const ip =
      (Array.isArray(rawForwarded) ? rawForwarded[0] : rawForwarded?.split(',')[0])?.trim() ??
      req.ip ??
      req.socket.remoteAddress ??
      'unknown';
    const userAgent = req.headers['user-agent'] ?? null;
    const user = (req as any).user;
    const userId = user?.id ?? null;
    const payload = sanitize(req.body);
    const startedAt = Date.now();
    const requestId = this.cls.getId() ?? null;

    // Use response.on('finish') to get the true final status code safely
    res.on('finish', () => {
      const executionTime = Date.now() - startedAt;
      const responseStatus = res.statusCode;

      this.prisma.auditLog
        .create({
          data: {
            requestId,
            endpoint: url,
            method,
            ip,
            userAgent,
            userId,
            payload: payload ?? {},
            responseStatus,
            executionTime,
          },
        })
        .catch((err) =>
          this.logger.error('AuditLog save failed', err?.message),
        );
    });

    return next.handle();
  }
}
