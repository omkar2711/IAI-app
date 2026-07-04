import { UserRole } from '@prisma/client';
import { IsIn, IsString } from 'class-validator';

export class GoogleAuthDto {
  @IsString()
  idToken: string;

  @IsIn(['learner', 'instructor', 'admin'])
  role: UserRole;
}
