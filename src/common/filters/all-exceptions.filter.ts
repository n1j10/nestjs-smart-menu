import {
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';

const PRISMA_ERRORS: Record<string, () => HttpException> = {
  P2002: () => new ConflictException('هذه القيمة مستخدمة من قبل'),
  P2003: () => new ConflictException('العنصر مرتبط ببيانات ثانية أو يشير لعنصر غير موجود'),
  P2025: () => new NotFoundException('العنصر غير موجود'),
};

const isEnglish = (message: string) => !/[\u0600-\u06FF]/.test(message);

/** Sends every error as { success: false, message, details } with an Arabic message. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const exception = this.toHttpException(error);
    if (exception.getStatus() >= 500) this.logger.error(`${request.method} ${request.path}`, error);
    if (response.headersSent) return;

    const body = exception.getResponse();
    response.status(exception.getStatus()).json({
      success: false,
      message: exception.message,
      details: typeof body === 'object' && 'details' in body ? body.details : undefined,
    });
  }

  private toHttpException(error: unknown): HttpException {
    if (error instanceof HttpException) return this.translate(error);

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code in PRISMA_ERRORS) {
      return PRISMA_ERRORS[error.code]();
    }

    // Errors raised while reading the body, such as an oversized one.
    const { expose, status } = error as { expose?: boolean; status?: number };
    if (expose && status && status < 500) return new HttpException('الطلب غير صالح', status);

    return new InternalServerErrorException('صار خطأ بالسيرفر، حاول مرة ثانية');
  }

  /** The application writes its messages in Arabic, so an English one comes from NestJS. */
  private translate(exception: HttpException): HttpException {
    if (!isEnglish(exception.message)) return exception;
    if (exception instanceof NotFoundException) return new NotFoundException('المسار غير موجود');
    if (exception instanceof BadRequestException) return new BadRequestException('الطلب غير صالح');
    return new HttpException('الطلب غير صالح', exception.getStatus());
  }
}
