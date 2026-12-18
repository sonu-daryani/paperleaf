import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Response } from 'express';

// Same envelope the frontend already parses: { success: false, error: { code, message, details } }
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let status = 500;
    let message = 'Internal server error';
    let details: unknown = null;
    let code = 'internal_error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as any;
      code = status === 400 && Array.isArray(body?.message) ? 'validation_error' : 'http_error';
      if (typeof body === 'string') {
        message = body;
      } else if (Array.isArray(body?.message)) {
        message = 'Validation error';
        details = body.message;
        status = 422;
      } else if (typeof body?.message === 'string') {
        message = body.message;
        if (body.details !== undefined) details = body.details;
      } else if (body?.message && typeof body.message === 'object') {
        message = body.message.message ?? 'Error';
        details = body.message;
      }
    } else {
      this.logger.error((exception as Error)?.stack || String(exception));
      message = (exception as Error)?.message || message;
    }

    if (status === 401) res.setHeader('WWW-Authenticate', 'Bearer');
    res.status(status).json({ success: false, error: { code, message, details } });
  }
}
