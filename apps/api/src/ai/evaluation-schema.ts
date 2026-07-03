// Shared "wire" shape returned by the LLM tool call / structured JSON output.
// competencyScores is an array (not a keyed object) because JSON Schema /
// Gemini's responseSchema can't express dynamic object keys — we convert
// this to the Record<string, CompetencyScore> shape shared-types expects
// after parsing.
export interface RawEvaluationOutput {
  overallScore: number;
  competencyScores: Array<{
    id: string;
    score: number;
    evidenceQuote: string;
    justification: string;
  }>;
  strengths: string[];
  improvements: string[];
  actionableTip: string;
}

export const EVALUATION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    overallScore: {
      type: 'number',
      description: 'Weighted average across all competencies, 1-5, one decimal place',
    },
    competencyScores: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          score: { type: 'number' },
          evidenceQuote: { type: 'string' },
          justification: { type: 'string' },
        },
        required: ['id', 'score', 'evidenceQuote', 'justification'],
      },
    },
    strengths: { type: 'array', items: { type: 'string' } },
    improvements: { type: 'array', items: { type: 'string' } },
    actionableTip: { type: 'string' },
  },
  required: [
    'overallScore',
    'competencyScores',
    'strengths',
    'improvements',
    'actionableTip',
  ],
} as const;

export function toEvaluationResult(raw: RawEvaluationOutput) {
  const competencyScores: Record<
    string,
    { score: number; evidenceQuote: string; justification: string }
  > = {};
  for (const c of raw.competencyScores) {
    competencyScores[c.id] = {
      score: c.score,
      evidenceQuote: c.evidenceQuote,
      justification: c.justification,
    };
  }
  return {
    overallScore: raw.overallScore,
    competencyScores,
    strengths: raw.strengths.slice(0, 3),
    improvements: raw.improvements.slice(0, 3),
    actionableTip: raw.actionableTip,
  };
}
