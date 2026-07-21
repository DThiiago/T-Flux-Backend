import { Injectable, ConsoleLogger, Scope } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';

/**
 * Custom Logger that automatically prepends the Correlation ID (Request ID)
 * to every log message, enabling easy tracing across the system.
 */
@Injectable()
export class AppLogger extends ConsoleLogger {
  constructor(private readonly cls: ClsService) {
    super();
  }

  protected formatContext(context: string): string {
    const reqId = this.cls.getId();
    const reqIdStr = reqId ? `[Req: ${reqId}] ` : '';
    return super.formatContext(context) + reqIdStr;
  }
}
