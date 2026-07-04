import { ExperienceLevel } from '@prisma/client';
import { IsArray, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class StartInterviewDto {
  @IsString()
  @MinLength(2)
  role: string;

  @IsIn(['fresher', 'junior', 'mid', 'senior'])
  experienceLevel: ExperienceLevel;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  skills?: string[];

  @IsString()
  @IsOptional()
  jdText?: string;
}
