import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';

/** For updates: refuses a body without any known field. */
@Injectable()
export class NotEmptyPipe<T extends object> implements PipeTransform<T, T> {
  transform(body: T) {
    if (Object.values(body).every((value) => value === undefined)) {
      throw new BadRequestException({
        message: 'البيانات المرسلة غير صحيحة',
        details: [{ field: '', message: 'أرسل حقل واحد على الأقل' }],
      });
    }
    return body;
  }
}
