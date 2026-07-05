import { EvaluationInput } from './evaluation.types';

export const EVALUATION_SYSTEM_PROMPT = `You are a senior technical interviewer scoring a candidate's answer against a fixed rubric. Be strict and evidence-based: every competency score must be justified by quoting or paraphrasing the specific part of the answer that supports it. If the answer does not address a competency at all, score it low and say so explicitly rather than being generous. Do not let confident or lengthy writing substitute for correctness.`;

export function buildEvaluationUserPrompt(input: EvaluationInput): string {
  const competencyList = input.competencies
    .map((c) => `- ${c.id} ("${c.label}", weight ${c.weight})`)
    .join('\n');

  const scoreBandList = Object.entries(input.scoreBands)
    .map(([score, description]) => `${score}: ${description}`)
    .join('\n');

  const idealPoints =
    input.idealAnswerPoints.length > 0
      ? input.idealAnswerPoints.map((p) => `- ${p}`).join('\n')
      : '(none provided)';

  const framingNote =
    input.questionType === 'code'
      ? "The candidate's answer is source code (or code plus explanation). Review it the way a senior engineer would in code review: check correctness of the logic, edge case handling, time/space complexity, and code quality/readability — not just whether it looks plausible."
      : "The candidate's answer is a written explanation. Judge the clarity and correctness of their reasoning.";

  return `${framingNote}

## Question: ${input.questionTitle}
${input.questionPrompt}

## Points a strong answer would cover
${idealPoints}

## Competencies to score (1-5 each)
${competencyList}

## Score band meaning (applies to every competency)
${scoreBandList}

## Candidate's answer
"""
${input.answerText}
"""

Score every competency listed above, each with a 1-5 score, a short quoted/paraphrased piece of evidence from the answer, and a one-sentence justification. Then compute an overall score as the weighted average (weights given above), rounded to one decimal. Provide up to 3 strengths, up to 3 improvements, and one specific actionable tip the candidate can use next time. Return only the structured result — no extra commentary.`;
}
