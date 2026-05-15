import { Sparkles } from 'lucide-react';

const AiChatButton = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    title="AI Help"
    aria-label="Open AI Help"
    className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl ring-4 ring-primary/10 transition hover:-translate-y-0.5 hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/25"
  >
    <Sparkles className="h-6 w-6" />
    <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-success ring-2 ring-background" />
  </button>
);

export default AiChatButton;
