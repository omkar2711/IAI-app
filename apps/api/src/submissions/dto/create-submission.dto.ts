import { IsString, IsUUID, MinLength } from 'class-validator';

export class CreateSubmissionDto {
  @IsUUID()
  questionId: string;

  @IsString()
  @MinLength(10)
  answerText: string;
}
