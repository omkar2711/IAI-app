import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Interview AI</h1>
      <p className="text-black/70 dark:text-white/70">
        Practice interview questions and get AI-scored feedback against a
        rubric — strengths, gaps, and a concrete tip for next time.
      </p>
      <Link
        href="/practice"
        className="self-start rounded bg-black px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        Browse practice questions
      </Link>
    </div>
  );
}
