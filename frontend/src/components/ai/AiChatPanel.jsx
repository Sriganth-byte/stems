import { useMemo, useRef, useState } from 'react';
import { Bot, RotateCcw, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import aiApi from './aiApi';
import AiActionPreview from './AiActionPreview';
import AiChatMessage from './AiChatMessage';
import AiContextBanner from './AiContextBanner';
import AiSuggestionChips from './AiSuggestionChips';
import AiTypingIndicator from './AiTypingIndicator';

const AiChatPanel = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi. I use your role access plus a multi-model local AI review to help with summaries, risks, analytics, search, and drafting.' },
  ]);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastPayload, setLastPayload] = useState(null);
  const [actions, setActions] = useState([]);
  const inputRef = useRef(null);

  const pageContext = useMemo(() => ({
    current_page: location.pathname,
  }), [location.pathname]);

  if (!isOpen) return null;

  const sendMessage = async (text = input) => {
    const content = text.trim();
    if (!content || loading) return;
    const payload = { message: content, session_id: sessionId, page_context: pageContext };
    setLastPayload(payload);
    setMessages((items) => [...items, { role: 'user', content }]);
    setInput('');
    setError('');
    setLoading(true);
    setActions([]);

    try {
      const response = await aiApi.chat(payload);
      // aiApi unwraps axios r.data → gives us the JSON body {success, message, data:{...}}
      // The actual AI payload is in response.data
      const data = response?.data || response || {};
      setSessionId(data.session_id || sessionId);
      const modelNote = data.models?.length ? `\n\n_Model review: ${data.models.join(', ')}_` : '';
      setMessages((items) => [...items, { role: 'assistant', content: `${data.answer || 'I could not generate a reliable response for this request.'}${modelNote}` }]);
      setActions(data.suggested_actions || []);
    } catch (err) {
      const message = err.response?.data?.message || 'AI assistant is currently unavailable. Please try again later.';
      setError(message);
      setMessages((items) => [...items, { role: 'assistant', content: message }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const retry = () => {
    if (!lastPayload) return;
    setInput(lastPayload.message);
    sendMessage(lastPayload.message);
  };

  const clearChat = () => {
    setMessages([{ role: 'assistant', content: 'New chat started. What should we improve, explain, or prioritize?' }]);
    setSessionId(null);
    setActions([]);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[1px] sm:bg-black/10">
      <aside className="flex h-full w-full flex-col border-l border-border bg-card shadow-2xl sm:mr-5 sm:mt-5 sm:h-[calc(100vh-2.5rem)] sm:max-w-[520px] sm:rounded-lg sm:border">
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-foreground">AI Command Assistant</h2>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Sparkles className="h-3 w-3 text-primary" /> Multi-model Ollama reasoning
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={clearChat} title="New chat" className="rounded-md p-2 hover:bg-muted">
              <Trash2 className="h-4 w-4" />
            </button>
            <button type="button" onClick={onClose} title="Close" className="rounded-md p-2 hover:bg-muted">
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <AiContextBanner user={user} />
        <AiSuggestionChips role={user?.role} onSelect={sendMessage} />

        <div className="flex-1 space-y-3 overflow-y-auto bg-muted/10 px-4 py-4">
          {messages.map((message, index) => (
            <AiChatMessage key={`${message.role}-${index}`} message={message} />
          ))}
          {loading && <AiTypingIndicator />}
        </div>

        {error && (
          <div className="border-t border-border px-4 py-2 text-sm text-danger">
            <span>{error}</span>
            <button type="button" onClick={retry} className="ml-3 inline-flex items-center gap-1 font-semibold text-foreground">
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        <AiActionPreview actions={actions} />

        <form
          className="border-t border-border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
          }}
        >
          <div className="flex gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask for insights, risks, summaries, or next actions"
              className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button type="submit" disabled={loading || !input.trim()} className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-[11px] font-medium text-muted-foreground">
            Answers are limited to your authorized role data and reviewed before display.
          </p>
        </form>
      </aside>
    </div>
  );
};

export default AiChatPanel;
