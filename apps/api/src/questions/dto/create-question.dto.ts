import { QuestionDifficulty, QuestionType } from '@prisma/client';
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';

export class CreateQuestionDto {
  @IsString()
  @MinLength(3)
  title: string;

  @IsString()
  @MinLength(10)
  prompt: string;

  @IsIn(['code', 'mcq', 'subjective'])
  type: QuestionType;

  @IsUUID()
  trackId: string;

  @IsIn(['easy', 'medium', 'hard'])
  difficulty: QuestionDifficulty;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  idealAnswerPoints?: string[];

  @IsString()
  @IsOptional()
  codeLanguage?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  mcqOptions?: string[];

  @IsInt()
  @Min(0)
  @IsOptional()
  mcqCorrectIndex?: number;

  @IsString()
  @IsOptional()
  mcqExplanation?: string;
}
