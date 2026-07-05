import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { QuestionsModule } from './questions/questions.module';
import { AiModule } from './ai/ai.module';
import { SubmissionsModule } from './submissions/submissions.module';
import { InterviewsModule } from './interviews/interviews.module';
import { TracksModule } from './tracks/tracks.module';
import { UsersModule } from './users/users.module';
import { SpeechModule } from './speech/speech.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    QuestionsModule,
    AiModule,
    SubmissionsModule,
    InterviewsModule,
    TracksModule,
    UsersModule,
    SpeechModule,
  ],
})
export class AppModule {}
