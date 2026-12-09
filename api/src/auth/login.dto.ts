import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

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
