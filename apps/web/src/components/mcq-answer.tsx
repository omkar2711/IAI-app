"use client";

export function McqAnswer({
  options,
  selected,
  onSelect,
}: {
  options: string[];
  selected: number | null;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {options.map((option, index) => (
        <label
          key={index}
          className={`flex cursor-pointer items-center gap-3 rounded border px-4 py-3 text-sm ${
            selected === index
              ? "border-black dark:border-white"
              : "border-black/15 dark:border-white/15"
          }`}
        >
          <input
            type="radio"
            name="mcq-option"
            checked={selected === index}
            onChange={() => onSelect(index)}
          />
          {option}
        </label>
      ))}
    </div>
  );
}
