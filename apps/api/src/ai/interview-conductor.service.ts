import { Inject, Injectable } from '@nestjs/common';
import { LLM_PROVIDER } from './evaluation.types';
import type { InterviewTurnRecord, LlmProvider } from './evaluation.types';

interface InterviewContext {
  role: string;
  skills: string[];
  jdText: string | null;
  turns: InterviewTurnRecord[];
}

@Injectable()
export class InterviewConductorService {
  constructor(@Inject(LLM_PROVIDER) private readonly provider: LlmProvider) {}

  get modelName() {
    return this.provider.modelName;
  }

  nextQuestion(context: InterviewContext) {
    return this.provider.generateNextQuestion(context);
  }

  evaluateInterview(context: InterviewContext) {
    return this.provider.evaluateInterview(context);
  }
}
