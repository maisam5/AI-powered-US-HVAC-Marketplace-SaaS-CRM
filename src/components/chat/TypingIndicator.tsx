export function TypingIndicator() {
  return (
    <div
      className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-border bg-background px-4 py-3 w-fit"
      aria-label="Assistant is typing"
    >
      <span className="size-2 animate-bounce rounded-full bg-primary/60 [animation-delay:-0.3s]" />
      <span className="size-2 animate-bounce rounded-full bg-primary/60 [animation-delay:-0.15s]" />
      <span className="size-2 animate-bounce rounded-full bg-primary/60" />
    </div>
  );
}
