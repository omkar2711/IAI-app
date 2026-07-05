"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] items-center justify-center text-sm text-black/50 dark:text-white/50">
      Loading editor...
    </div>
  ),
});

const LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "java",
  "sql",
  "cpp",
  "csharp",
  "go",
];

export function CodeAnswerEditor({
  value,
  onChange,
  defaultLanguage,
}: {
  value: string;
  onChange: (value: string) => void;
  defaultLanguage: string;
}) {
  const [language, setLanguage] = useState(
    LANGUAGES.includes(defaultLanguage) ? defaultLanguage : "javascript",
  );

  return (
    <div className="flex flex-col gap-2">
      <select
        className="w-fit rounded border border-black/15 px-2 py-1 text-xs dark:border-white/15 dark:bg-transparent"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>
      <div className="overflow-hidden rounded border border-black/15 dark:border-white/15">
        <MonacoEditor
          height="360px"
          language={language}
          value={value}
          onChange={(v) => onChange(v ?? "")}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
