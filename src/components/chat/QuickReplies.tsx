"use client";

interface QuickRepliesProps {
  options: string[];
  onSelect: (text: string) => void;
  disabled?: boolean;
}

export function QuickReplies({
  options,
  onSelect,
  disabled = false,
}: QuickRepliesProps) {
  if (options.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick replies">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(opt)}
          className="rounded-full border border-primary/25 bg-secondary/60 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:border-primary hover:bg-secondary disabled:opacity-50"
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
