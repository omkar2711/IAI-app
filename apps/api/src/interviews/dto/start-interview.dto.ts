import { IsArray, IsOptional, IsString, MinLength } from 'class-validator';

export class StartInterviewDto {
  @IsString()
  @MinLength(2)
  role: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  skills?: string[];

  @IsString()
  @IsOptional()
  jdText?: string;
}
