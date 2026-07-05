import { IsIn } from 'class-validator';
import { UserRole } from '@prisma/client';

export class UpdateUserRoleDto {
  @IsIn(['learner', 'instructor', 'admin'])
  role: UserRole;
}
