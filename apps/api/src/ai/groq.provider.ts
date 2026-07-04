import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';
import { EVALUATION_SYSTEM_PROMPT, buildEvaluationUserPrompt } from './prompt';
import {
  EVALUATION_JSON_SCHEMA,
  RawEvaluationOutput,
  toEvaluationResult,
} from './evaluation-schema';
import {
  INTERVIEW_CONDUCTOR_SYSTEM_PROMPT,
  INTERVIEW_EVALUATOR_SYSTEM_PROMPT,
  buildInterviewEvaluationPrompt,
  buildNextQuestionPrompt,
} from './interview-prompt';
import {
  EvaluationInput,
  InterviewEvaluationInput,
  LlmProvider,
  NextQuestionInput,
} from './evaluation.types';

const TOOL_NAME = 'submit_evaluation';

@Injectable()
export class GroqProvider implements LlmProvider {
  readonly modelName = 'llama-3.3-70b-versatile';
  private client: Groq | null = null;

  constructor(private readonly configService: ConfigService) {}

  // Lazy client init: both providers are constructed by Nest DI regardless
  // of which LLM_PROVIDER is active, so reading the API key here (instead
  // of the constructor) avoids requiring both GROQ_API_KEY and
  // GEMINI_API_KEY just to boot the app.
  private getClient(): Groq {
    if (!this.client) {
      this.client = new Groq({
        apiKey: this.configService.getOrThrow<string>('GROQ_API_KEY'),
      });
    }
    return this.client;
  }

  private async runStructuredEvaluation(systemPrompt: string, userPrompt: string) {
    const completion = await this.getClient().chat.completions.create({
      model: this.modelName,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      tools: [
        {
          type: 'function',
          function: {
            name: TOOL_NAME,
            description: 'Submit the structured evaluation',
            parameters: EVALUATION_JSON_SCHEMA,
          },
        },
      ],
      tool_choice: { type: 'function', function: { name: TOOL_NAME } },
    });

    const toolCall = completion.choices[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      throw new InternalServerErrorException(
        'Groq did not return a structured evaluation',
      );
    }

    const raw = JSON.parse(toolCall.function.arguments) as RawEvaluationOutput;
    return toEvaluationResult(raw);
  }

  evaluate(input: EvaluationInput) {
    return this.runStructuredEvaluation(
      EVALUATION_SYSTEM_PROMPT,
      buildEvaluationUserPrompt(input),
    );
  }

  evaluateInterview(input: InterviewEvaluationInput) {
    return this.runStructuredEvaluation(
      INTERVIEW_EVALUATOR_SYSTEM_PROMPT,
      buildInterviewEvaluationPrompt(input),
    );
  }

  async generateNextQuestion(input: NextQuestionInput): Promise<string> {
    const completion = await this.getClient().chat.completions.create({
      model: this.modelName,
      temperature: 0.6,
      messages: [
        { role: 'system', content: INTERVIEW_CONDUCTOR_SYSTEM_PROMPT },
        { role: 'user', content: buildNextQuestionPrompt(input) },
      ],
    });

    const question = completion.choices[0]?.message?.content?.trim();
    if (!question) {
      throw new InternalServerErrorException('Groq did not return a question');
    }
    return question;
  }
}
