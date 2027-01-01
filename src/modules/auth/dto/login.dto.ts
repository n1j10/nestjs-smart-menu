import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { IsText } from '../../../common/decorators/validation.decorators.js';

export class LoginDto {
  @IsText(50)
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  password: string;
}
