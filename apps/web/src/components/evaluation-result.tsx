import type { SubmissionWithEvaluation } from "@/lib/api";

export function EvaluationResultView({
  evaluation,
}: {
  evaluation: NonNullable<SubmissionWithEvaluation["evaluation"]>;
}) {
  const competencyEntries = Object.entries(evaluation.competencyScores);

  return (
    <div className="mt-8 flex flex-col gap-6 rounded border border-black/10 p-5 dark:border-white/10">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Evaluation</h2>
        <span className="text-2xl font-semibold">
          {evaluation.overallScore.toFixed(1)}
          <span className="text-sm font-normal text-black/50 dark:text-white/50">
            {" "}
            / 5
          </span>
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {competencyEntries.map(([id, c]) => (
          <div key={id}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium capitalize">
                {id.replace(/_/g, " ")}
              </span>
              <span>{c.score} / 5</span>
            </div>
            <p className="text-sm text-black/70 dark:text-white/70">
              {c.justification}
            </p>
            <p className="mt-1 text-sm italic text-black/50 dark:text-white/50">
              &ldquo;{c.evidenceQuote}&rdquo;
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="mb-1 text-sm font-medium">Strengths</h3>
          <ul className="list-inside list-disc text-sm text-black/70 dark:text-white/70">
            {evaluation.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-1 text-sm font-medium">Improvements</h3>
          <ul className="list-inside list-disc text-sm text-black/70 dark:text-white/70">
            {evaluation.improvements.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded bg-black/5 p-3 text-sm dark:bg-white/10">
        <span className="font-medium">Actionable tip: </span>
        {evaluation.actionableTip}
      </div>
    </div>
  );
}
