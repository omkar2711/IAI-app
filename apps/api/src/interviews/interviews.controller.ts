import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { InterviewsService } from './interviews.service';
import { StartInterviewDto } from './dto/start-interview.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';

@UseGuards(JwtAuthGuard)
@Controller('interviews')
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @Post()
  start(
    @CurrentUser() user: { userId: string },
    @Body() dto: StartInterviewDto,
  ) {
    return this.interviewsService.start(user.userId, dto);
  }

  @Post(':id/answer')
  submitAnswer(
    @CurrentUser() user: { userId: string },
    @Param('id') id: string,
    @Body() dto: SubmitAnswerDto,
  ) {
    return this.interviewsService.submitAnswer(user.userId, id, dto);
  }

  @Get()
  findAll(@CurrentUser() user: { userId: string }) {
    return this.interviewsService.findAllForUser(user.userId);
  }

  @Get(':id')
  findOne(@CurrentUser() user: { userId: string }, @Param('id') id: string) {
    return this.interviewsService.findOne(id, user.userId);
  }
}
