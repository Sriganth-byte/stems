const AiTypingIndicator = () => (
  <div className="flex justify-start">
    <div className="flex items-center gap-1 rounded-lg bg-muted px-3 py-3">
      <span className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground" />
      <span className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground [animation-delay:120ms]" />
      <span className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground [animation-delay:240ms]" />
    </div>
  </div>
);

export default AiTypingIndicator;
