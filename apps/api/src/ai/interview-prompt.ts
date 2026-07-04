import type { ExperienceLevel } from '@prisma/client';
import { InterviewEvaluationInput, NextQuestionInput } from './evaluation.types';

export const INTERVIEW_CONDUCTOR_SYSTEM_PROMPT = `You are conducting a live mock interview. Ask exactly one question at a time, adapt to the candidate's answers, and mix behavioral and technical questions appropriate to the role. Calibrate every question's difficulty and depth to the candidate's stated experience level — do not ask a fresher to design a distributed system, and do not ask a senior candidate only textbook-level questions. Never repeat a topic already covered. Never reveal scoring or grading. Respond with only the next question — no preamble, no numbering, no extra commentary.`;

export const INTERVIEW_EVALUATOR_SYSTEM_PROMPT = `You are a senior interviewer scoring a completed mock interview transcript against a fixed rubric. Judge the candidate against what's reasonable for their stated experience level, not an absolute expert standard — a fresher giving a solid fundamentals-level answer can earn a high score, while the same answer from a senior candidate should not. Be strict and evidence-based: every competency score must be justified by quoting or paraphrasing specific parts of the candidate's answers. If a competency wasn't really demonstrated, score it low and say so explicitly rather than being generous.`;

export const EXPERIENCE_LEVEL_DESCRIPTIONS: Record<ExperienceLevel, string> = {
  fresher:
    '0-1 years, likely little or no professional experience — focus on fundamentals, learning ability, and simple applied problems rather than production war-stories or system design',
  junior:
    '1-3 years, some hands-on experience — moderate depth expected, can discuss real (if small-scale) projects',
  mid: '3-6 years, solid independent contributor — expects design tradeoffs, ownership of features end-to-end, and reasonable depth under follow-up questions',
  senior:
    '6+ years, expects system design, cross-team tradeoffs, mentorship/leadership scenarios, and deep technical follow-ups',
};

function formatExperienceLevel(level: ExperienceLevel): string {
  return `${level} (${EXPERIENCE_LEVEL_DESCRIPTIONS[level]})`;
}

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

## Candidate's experience level
${formatExperienceLevel(input.experienceLevel)}

## Candidate's stated skills
${skillsList}

## Job description
${jd}

## Interview so far
${formatTurnHistory(input.turns)}

Ask the next interview question. Base it on the role, skills, and job description above, and on how the candidate has answered so far — but calibrate its difficulty to the candidate's experience level above all else. Vary between behavioral and technical questions. Do not repeat a topic already covered. Return only the question text.`;
}

export const INTERVIEW_RUBRIC_COMPETENCIES = [
  { id: 'communication', label: 'Communication & clarity', weight: 0.2 },
  { id: 'technical_depth', label: 'Technical depth', weight: 0.25 },
  { id: 'problem_solving', label: 'Problem-solving approach', weight: 0.25 },
  { id: 'structure_and_clarity', label: 'Structure of answers (e.g. STAR for behavioral)', weight: 0.15 },
  { id: 'confidence', label: 'Confidence & ownership', weight: 0.15 },
] as const;

export const INTERVIEW_SCORE_BANDS: Record<string, string> = {
  '1': 'Major gaps, largely unconvincing or off-topic for this candidate\'s level',
  '2': 'Partial competence, significant gaps relative to this candidate\'s level',
  '3': 'Adequate, meets the baseline bar for this candidate\'s level',
  '4': 'Strong, clear, and mostly complete relative to this candidate\'s level',
  '5': 'Excellent — top of the range for this candidate\'s level',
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

## Candidate's experience level
${formatExperienceLevel(input.experienceLevel)}

## Candidate's stated skills
${skillsList}

## Job description
${jd}

## Full interview transcript
${formatTurnHistory(input.turns)}

## Competencies to score (1-5 each)
${competencyList}

## Score band meaning (applies to every competency, relative to the candidate's stated experience level)
${scoreBandList}

Score every competency listed above based on the candidate's performance across the whole interview, judged against what's reasonable for their stated experience level — not an absolute expert bar. Give each competency a 1-5 score, a short quoted/paraphrased piece of evidence from their answers, and a one-sentence justification. Then compute an overall score as the weighted average (weights given above), rounded to one decimal. Provide up to 3 strengths, up to 3 improvements, and one specific actionable tip. Return only the structured result — no extra commentary.`;
}
