import { BadRequestException, Injectable, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

interface FieldError {
  field: string;
  message: string;
}

const flatten = (errors: ValidationError[], parent = ''): FieldError[] =>
  errors.flatMap(({ property, constraints = {}, children = [] }) => {
    const field = parent + property;
    const own = Object.values(constraints).map((message) => ({ field, message }));
    return [...own, ...flatten(children, `${field}.`)];
  });

/** Checks request data against its DTO and drops the fields the DTO does not have. */
@Injectable()
export class AppValidationPipe extends ValidationPipe {
  constructor() {
    super({
      transform: true,
      whitelist: true,
      forbidUnknownValues: true,
      exceptionFactory: (errors) =>
        new BadRequestException({
          message: 'البيانات المرسلة غير صحيحة',
          details: flatten(errors),
        }),
    });
  }
}
