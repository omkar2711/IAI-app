import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EvaluationService } from './evaluation.service';
import { InterviewConductorService } from './interview-conductor.service';
import { LLM_PROVIDER } from './evaluation.types';
import { GroqProvider } from './groq.provider';
import { GeminiProvider } from './gemini.provider';

@Module({
  imports: [ConfigModule],
  providers: [
    GroqProvider,
    GeminiProvider,
    {
      provide: LLM_PROVIDER,
      inject: [ConfigService, GroqProvider, GeminiProvider],
      useFactory: (
        configService: ConfigService,
        groqProvider: GroqProvider,
        geminiProvider: GeminiProvider,
      ) => {
        const provider = configService.get<string>('LLM_PROVIDER', 'groq');
        return provider === 'gemini' ? geminiProvider : groqProvider;
      },
    },
    EvaluationService,
    InterviewConductorService,
  ],
  exports: [EvaluationService, InterviewConductorService],
})
export class AiModule {}
