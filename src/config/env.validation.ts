import { Type, plainToInstance } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, IsUrl, Min, MinLength, validateSync } from 'class-validator';

class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  PORT = 4000;

  // Render provides the public address of the service itself.
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true, require_tld: false })
  CLIENT_ORIGIN = process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';

  @Type(() => Number)
  @IsInt()
  @Min(0)
  TRUST_PROXY = 0;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;
}

/** Stops the start-up with the names of the wrong variables, never their values. */
export function validateEnv(env: NodeJS.ProcessEnv) {
  const variables = plainToInstance(EnvironmentVariables, env, {
    exposeDefaultValues: true,
  });
  const errors = validateSync(variables);
  if (errors.length > 0) {
    const names = errors.map((error) => error.property).join(', ');
    throw new Error(`Missing or invalid values in .env: ${names}`);
  }
  return variables;
}
