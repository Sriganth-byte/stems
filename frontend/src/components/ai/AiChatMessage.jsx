import { Copy } from 'lucide-react';
import AiMarkdown from './AiMarkdown';

const AiChatMessage = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-6 shadow-sm ${
          isUser
            ? 'bg-primary text-primary-foreground rounded-br-sm'
            : 'bg-muted text-foreground rounded-bl-sm border border-border/60'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
        ) : (
          <AiMarkdown content={message.content} />
        )}

        {!isUser && (
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(message.content)}
            className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground opacity-60 transition-opacity hover:opacity-100"
            title="Copy response"
          >
            <Copy className="h-3 w-3" />
            Copy
          </button>
        )}
      </div>
    </div>
  );
};

export default AiChatMessage;
