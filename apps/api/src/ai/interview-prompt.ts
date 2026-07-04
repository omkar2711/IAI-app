import { InterviewEvaluationInput, NextQuestionInput } from './evaluation.types';

export const INTERVIEW_CONDUCTOR_SYSTEM_PROMPT = `You are conducting a live mock interview. Ask exactly one question at a time, adapt to the candidate's answers, and mix behavioral and technical questions appropriate to the role. Never repeat a topic already covered. Never reveal scoring or grading. Respond with only the next question — no preamble, no numbering, no extra commentary.`;

export const INTERVIEW_EVALUATOR_SYSTEM_PROMPT = `You are a senior interviewer scoring a completed mock interview transcript against a fixed rubric. Be strict and evidence-based: every competency score must be justified by quoting or paraphrasing specific parts of the candidate's answers. If a competency wasn't really demonstrated, score it low and say so explicitly rather than being generous.`;

export function buildIntroQuestion(role: string): string {
  return `Tell me a bit about yourself and your background relevant to the ${role} role.`;
}

function formatTurnHistory(turns: NextQuestionInput['turns']): string {
  return turns
    .map((t, i) => {
      const answer = t.answerText ?? '(no answer recorded)';
      return `Q${i + 1}: ${t.question}\nA${i + 1}: ${answer}`;
    })
    .join('\n\n');
}

export function buildNextQuestionPrompt(input: NextQuestionInput): string {
  const skillsList = input.skills.length > 0 ? input.skills.join(', ') : '(none specified)';
  const jd = input.jdText ? input.jdText : '(none provided)';

  return `## Role
${input.role}

## Candidate's stated skills
${skillsList}

## Job description
${jd}

## Interview so far
${formatTurnHistory(input.turns)}

Ask the next interview question. Base it on the role, skills, and job description above, and on how the candidate has answered so far. Vary between behavioral and technical questions. Do not repeat a topic already covered. Return only the question text.`;
}

export const INTERVIEW_RUBRIC_COMPETENCIES = [
  { id: 'communication', label: 'Communication & clarity', weight: 0.2 },
  { id: 'technical_depth', label: 'Technical depth', weight: 0.25 },
  { id: 'problem_solving', label: 'Problem-solving approach', weight: 0.25 },
  { id: 'structure_and_clarity', label: 'Structure of answers (e.g. STAR for behavioral)', weight: 0.15 },
  { id: 'confidence', label: 'Confidence & ownership', weight: 0.15 },
] as const;

export const INTERVIEW_SCORE_BANDS: Record<string, string> = {
  '1': 'Major gaps, largely unconvincing or off-topic',
  '2': 'Partial competence, significant gaps',
  '3': 'Adequate, meets baseline bar for the role',
  '4': 'Strong, clear, and mostly complete across the interview',
  '5': 'Excellent, expert-level performance throughout',
};

export function buildInterviewEvaluationPrompt(input: InterviewEvaluationInput): string {
  const skillsList = input.skills.length > 0 ? input.skills.join(', ') : '(none specified)';
  const jd = input.jdText ? input.jdText : '(none provided)';

  const competencyList = INTERVIEW_RUBRIC_COMPETENCIES.map(
    (c) => `- ${c.id} ("${c.label}", weight ${c.weight})`,
  ).join('\n');

  const scoreBandList = Object.entries(INTERVIEW_SCORE_BANDS)
    .map(([score, description]) => `${score}: ${description}`)
    .join('\n');

  return `## Role
${input.role}

## Candidate's stated skills
${skillsList}

## Job description
${jd}

## Full interview transcript
${formatTurnHistory(input.turns)}

## Competencies to score (1-5 each)
${competencyList}

## Score band meaning (applies to every competency)
${scoreBandList}

Score every competency listed above based on the candidate's performance across the whole interview, each with a 1-5 score, a short quoted/paraphrased piece of evidence from their answers, and a one-sentence justification. Then compute an overall score as the weighted average (weights given above), rounded to one decimal. Provide up to 3 strengths, up to 3 improvements, and one specific actionable tip. Return only the structured result — no extra commentary.`;
}
