import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SpeechController } from './speech.controller';
import { ElevenLabsService } from './eleven-labs.service';

@Module({
  imports: [AuthModule],
  controllers: [SpeechController],
  providers: [ElevenLabsService],
})
export class SpeechModule {}
