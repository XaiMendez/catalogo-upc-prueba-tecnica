import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Parámetros de `GET /auth/login?username=...&password=...` (así lo define la prueba). */
export class LoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  username!: string;

  // Tope de longitud para no gastar CPU de scrypt con entradas enormes.
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  password!: string;
}
