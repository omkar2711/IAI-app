import { IsInt, IsOptional, IsString, IsUUID, Min, MinLength } from 'class-validator';

export class CreateSubmissionDto {
  @IsUUID()
  questionId: string;

  @IsString()
  @MinLength(1)
  @IsOptional()
  answerText?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  selectedOption?: number;
}
