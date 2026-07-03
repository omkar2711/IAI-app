import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { EVALUATION_SYSTEM_PROMPT, buildEvaluationUserPrompt } from './prompt';
import { RawEvaluationOutput, toEvaluationResult } from './evaluation-schema';
import { EvaluationInput, LlmProvider } from './evaluation.types';

const GEMINI_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    overallScore: { type: SchemaType.NUMBER },
    competencyScores: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: { type: SchemaType.STRING },
          score: { type: SchemaType.NUMBER },
          evidenceQuote: { type: SchemaType.STRING },
          justification: { type: SchemaType.STRING },
        },
        required: ['id', 'score', 'evidenceQuote', 'justification'],
      },
    },
    strengths: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    improvements: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
    },
    actionableTip: { type: SchemaType.STRING },
  },
  required: [
    'overallScore',
    'competencyScores',
    'strengths',
    'improvements',
    'actionableTip',
  ],
};

@Injectable()
export class GeminiProvider implements LlmProvider {
  readonly modelName = 'gemini-2.5-flash';
  private client: GoogleGenerativeAI | null = null;

  constructor(private readonly configService: ConfigService) {}

  // See GroqProvider for why this is lazy rather than constructed eagerly.
  private getClient(): GoogleGenerativeAI {
    if (!this.client) {
      this.client = new GoogleGenerativeAI(
        this.configService.getOrThrow<string>('GEMINI_API_KEY'),
      );
    }
    return this.client;
  }

  async evaluate(input: EvaluationInput) {
    const model = this.getClient().getGenerativeModel({
      model: this.modelName,
      systemInstruction: EVALUATION_SYSTEM_PROMPT,
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    });

    const result = await model.generateContent(
      buildEvaluationUserPrompt(input),
    );
    const text = result.response.text();
    if (!text) {
      throw new InternalServerErrorException(
        'Gemini did not return a structured evaluation',
      );
    }

    const raw = JSON.parse(text) as RawEvaluationOutput;
    return toEvaluationResult(raw);
  }
}
