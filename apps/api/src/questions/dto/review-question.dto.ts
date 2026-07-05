import { IsIn, IsOptional, IsString } from 'class-validator';

export class ReviewQuestionDto {
  @IsIn(['approved', 'rejected'])
  decision: 'approved' | 'rejected';

  @IsString()
  @IsOptional()
  feedback?: string;
}
