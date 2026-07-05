import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { QuestionDifficulty, QuestionType } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { ReviewQuestionDto } from './dto/review-question.dto';

@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get()
  findAll(
    @Query('trackSlug') trackSlug?: string,
    @Query('difficulty') difficulty?: QuestionDifficulty,
    @Query('type') type?: QuestionType,
  ) {
    return this.questionsService.findAll(trackSlug, difficulty, type);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('instructor')
  @Post()
  create(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateQuestionDto,
  ) {
    return this.questionsService.createSubmission(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('instructor')
  @Get('mine')
  findMine(@CurrentUser() user: { userId: string }) {
    return this.questionsService.findMineForInstructor(user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('pending')
  findPending() {
    return this.questionsService.findPendingForReview();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Patch(':id/review')
  review(
    @CurrentUser() user: { userId: string },
    @Param('id') id: string,
    @Body() dto: ReviewQuestionDto,
  ) {
    return this.questionsService.review(id, user.userId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.questionsService.findOne(id);
  }
}
