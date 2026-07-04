import { UserRole } from '@prisma/client';
import { IsEmail, IsIn, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsIn(['learner', 'instructor', 'admin'])
  role: UserRole;
}
