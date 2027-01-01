import { applyDecorators } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateBy,
  ValidateIf,
  ValidateNested,
  type ValidationOptions,
} from 'class-validator';

const MAX_INT = 2_147_483_647;

export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

/** The field may be left out, but null is refused. Use IsOptional to accept null too. */
export const IsUndefinable = () => ValidateIf((_, value) => value !== undefined);

export const IsId = (options?: ValidationOptions) =>
  applyDecorators(IsInt(options), Min(1, options), Max(MAX_INT, options));

export const IsText = (maxLength: number) =>
  applyDecorators(Trim(), IsString(), MaxLength(maxLength));

export const IsName = () => applyDecorators(IsText(100), IsNotEmpty());

export const IsHttpUrl = () =>
  applyDecorators(
    Trim(),
    MaxLength(500),
    ValidateBy({
      name: 'isHttpUrl',
      validator: {
        validate: (value) =>
          typeof value === 'string' && /^https?:$/.test(URL.parse(value)?.protocol ?? ''),
        defaultMessage: () => '$property must be an http or https address',
      },
    }),
  );

/** Whole Iraqi dinars. */
export const IsPrice = () => applyDecorators(IsInt(), Min(0), Max(1_000_000));

export const IsSortOrder = () => applyDecorators(IsInt(), Min(0), Max(10_000));

/** A list of 1 to maxSize objects, each checked against its own DTO. */
export const IsListOf = (createType: () => new () => object, maxSize: number) =>
  applyDecorators(
    IsArray(),
    ArrayMinSize(1),
    ArrayMaxSize(maxSize),
    IsObject({ each: true }),
    ValidateNested({ each: true }),
    Type(createType),
  );
